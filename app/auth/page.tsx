'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { createClient } from '@/lib/supabase/client';
import { isNativeApp, NATIVE_AUTH_REDIRECT } from '@/lib/native/platform';
import {
  resolvePostAuthPath,
  safeNextPath,
  type ProfileAccessState,
  type UserRole,
} from '@/lib/auth/roles';
import type { User } from '@supabase/supabase-js';
import {
  HeartHandshake,
  Mail,
  Lock,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Stethoscope
} from 'lucide-react';

function translateAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (normalized.includes('email not confirmed')) return 'Primero confirma tu correo desde el enlace que te enviamos.';
  if (normalized.includes('user already registered')) return 'Ese correo ya está registrado. Inicia sesión.';
  if (normalized.includes('password should be at least')) return 'La contraseña debe tener al menos 6 caracteres.';
  if (normalized.includes('provider is not enabled')) return 'Ese proveedor de inicio de sesión no está habilitado en Supabase.';
  if (normalized.includes('redirect_uri_mismatch') || normalized.includes('redirect uri')) return 'La URL de redirección no está autorizada en el proveedor (Google/Apple). Revisa la configuración OAuth.';
  return message;
}

/**
 * Obtiene el rol del perfil del usuario. Si todavía no existe el perfil
 * (por ejemplo, al primer login social), lo crea como cliente.
 */
async function resolveUserProfile(
  supabase: ReturnType<typeof createClient>,
  user: User
): Promise<ProfileAccessState> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      `No se pudo leer tu perfil (${error.message}). Verifica que la migración SQL de Supabase esté aplicada.`
    );
  }

  if (data?.role) {
    return {
      role: data.role as UserRole,
      onboarding_completed: Boolean(data.onboarding_completed),
    };
  }

  const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (typeof metadata.full_name === 'string' && metadata.full_name) ||
    (typeof metadata.name === 'string' && metadata.name) ||
    user.email?.split('@')[0] ||
    'Cliente';

  const { error: insertError } = await supabase.from('profiles').insert({
    id: user.id,
    email: user.email,
    full_name: fullName,
    role: 'client',
  });

  if (insertError) {
    throw new Error(
      `No se pudo crear tu perfil (${insertError.message}). Verifica que la migración SQL de Supabase esté aplicada.`
    );
  }

  return { role: 'client', onboarding_completed: false };
}

export default function AuthPage() {
  const router = useRouter();
  const supabase = createClient();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    const detail = (params.get('detail') || params.get('error_description') || '').trim();
    if (!error) return;

    const normalized = detail.toLowerCase();
    if (normalized.includes('access_denied') || error === 'access_denied') {
      setErrorMsg('Cancelaste el inicio de sesión con Google o tu cuenta no está autorizada para entrar a la app.');
      return;
    }
    if (
      normalized.includes('redirect') ||
      normalized.includes('code verifier') ||
      normalized.includes('flow state') ||
      normalized.includes('auth code')
    ) {
      setErrorMsg(
        'No se pudo completar el inicio de sesión con Google (la sesión expiró o cambió la dirección del sitio). Intenta de nuevo.'
      );
      return;
    }
    if (error === 'oauth') {
      setErrorMsg(
        detail
          ? `No se pudo completar el inicio de sesión con Google: ${detail}`
          : 'No se pudo completar el inicio de sesión con Google. Intenta de nuevo.'
      );
      return;
    }
    setErrorMsg(detail || 'No se pudo completar el inicio de sesión. Intenta de nuevo.');
  }, []);

  const getNextPath = () => safeNextPath(new URLSearchParams(window.location.search).get('next'));

  const handleOAuthLogin = async (provider: 'google') => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      // En la app nativa Google bloquea el OAuth dentro del WebView: se abre
      // una pestaña del sistema (Custom Tab) y Supabase regresa por el deep
      // link com.vet3d.driver://auth/callback, que NativeBridge intercambia.
      if (isNativeApp()) {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }
        if (!data?.url) {
          setErrorMsg('No se pudo iniciar el flujo de Google. Intenta de nuevo.');
          return;
        }
        const { Browser } = await import('@capacitor/browser');
        await Browser.open({ url: data.url, windowName: '_system' });
        return;
      }

      const next = getNextPath();
      // Guardamos el destino en una cookie para mantener la Redirect URL exacta
      // (/auth/callback) y que Supabase la permita sin comodines.
      if (next) {
        document.cookie = `oauth_next=${encodeURIComponent(next)}; path=/; max-age=600; SameSite=Lax`;
      } else {
        document.cookie = 'oauth_next=; path=/; max-age=0; SameSite=Lax';
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) setErrorMsg(translateAuthError(error.message));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar sesión con el proveedor.');
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setInfoMsg('');

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }

        // Si Supabase exige confirmar correo, no habrá sesión todavía.
        if (!data.session || !data.user) {
          setInfoMsg('Te enviamos un correo para confirmar tu cuenta. Abre el enlace y después inicia sesión.');
          setIsSignUp(false);
          return;
        }

        const profile = await resolveUserProfile(supabase, data.user);
        router.replace(resolvePostAuthPath(profile));
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErrorMsg(translateAuthError(error.message));
          return;
        }
        if (!data.user) {
          setErrorMsg('No se pudo iniciar sesión. Intenta de nuevo.');
          return;
        }

        const profile = await resolveUserProfile(supabase, data.user);
        router.replace(resolvePostAuthPath(profile, getNextPath()));
        router.refresh();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Ocurrió un error inesperado. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F9] text-slate-900 flex justify-center items-center p-4 font-sans">
      <div className="w-full max-w-md flex flex-col gap-6">

        {/* App Logo & Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-rappi-500 to-rappi-600 flex items-center justify-center text-white shadow-rappi-md mb-1">
            <HeartHandshake className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">
            VetCare <span className="text-rappi-500">SuperApp</span>
          </h1>
          <p className="text-xs text-slate-500 font-extrabold uppercase tracking-wider">
            {isSignUp ? 'Crea tu cuenta en 1 minuto' : 'Bienvenido de nuevo'}
          </p>
        </div>

        {/* Main Auth Card */}
        <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-5 rounded-[32px] shadow-clean-card">

          {/* Login con Google */}
          <div className="flex flex-col gap-3">
            <button
              onClick={() => handleOAuthLogin('google')}
              disabled={loading}
              type="button"
              className="w-full py-3.5 px-4 rounded-2xl bg-white border-2 border-slate-200 text-slate-800 font-black text-xs shadow-xs hover:bg-slate-50 active:translate-y-0.5 transition-all flex items-center justify-center gap-3"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continuar con Gmail / Google</span>
            </button>

            {errorMsg && (
              <p className="text-xs font-bold text-rose-500 text-center leading-snug" role="alert">{errorMsg}</p>
            )}
            {infoMsg && (
              <p className="text-xs font-bold text-emerald-600 text-center" role="status">{infoMsg}</p>
            )}

          </div>

          <div className="flex items-center gap-3 my-1">
            <div className="h-px bg-slate-200 flex-1" />
            <span className="text-[10px] font-black uppercase text-slate-400">O con tu correo</span>
            <div className="h-px bg-slate-200 flex-1" />
          </div>

          {/* Form Email / Password */}
          <form onSubmit={handleEmailAuth} className="flex flex-col gap-4">
            <Input3D
              label="Correo Electrónico"
              type="email"
              required
              icon={<Mail className="w-5 h-5 text-slate-400" />}
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input3D
              label="Contraseña"
              type="password"
              required
              icon={<Lock className="w-5 h-5 text-slate-400" />}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Button3D
              variant="rappi"
              fullWidth
              size="lg"
              type="submit"
              disabled={loading}
              icon={<ArrowRight className="w-5 h-5" />}
            >
              {loading ? 'Procesando...' : isSignUp ? 'Crear Cuenta' : 'Iniciar Sesión'}
            </Button3D>
          </form>

          {/* Toggle Login / SignUp */}
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs font-bold text-slate-600 hover:text-rappi-500 transition-colors"
            >
              {isSignUp ? '¿Ya tienes cuenta? Inicia Sesión' : '¿Eres nuevo en VetCare? Registrate'}
            </button>
          </div>
        </Card3D>
      </div>
    </div>
  );
}

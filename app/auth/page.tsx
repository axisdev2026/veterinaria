'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { createClient } from '@/lib/supabase/client';
import { getRoleHome, safeNextPath, type UserRole } from '@/lib/auth/roles';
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
  return message;
}

/**
 * Obtiene el rol del perfil del usuario. Si todavía no existe el perfil
 * (por ejemplo, al primer login social), lo crea como cliente.
 */
async function resolveUserRole(
  supabase: ReturnType<typeof createClient>,
  user: User
): Promise<UserRole> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      `No se pudo leer tu perfil (${error.message}). Verifica que la migración SQL de Supabase esté aplicada.`
    );
  }

  if (data?.role) return data.role as UserRole;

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

  return 'client';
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

  const getNextPath = () => safeNextPath(new URLSearchParams(window.location.search).get('next'));

  const handleOAuthLogin = async (provider: 'google' | 'apple') => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      const next = getNextPath();
      const redirectTo = `${window.location.origin}/auth/callback${
        next ? `?next=${encodeURIComponent(next)}` : ''
      }`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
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

        const role = await resolveUserRole(supabase, data.user);
        router.replace(getRoleHome(role));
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

        const role = await resolveUserRole(supabase, data.user);
        router.replace(getNextPath() ?? getRoleHome(role));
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

          {/* Social Logins (Google & Apple) */}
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

            <button
              onClick={() => handleOAuthLogin('apple')}
              disabled={loading}
              type="button"
              className="w-full py-3.5 px-4 rounded-2xl bg-slate-900 text-white font-black text-xs shadow-xs hover:bg-slate-800 active:translate-y-0.5 transition-all flex items-center justify-center gap-3"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 170 170">
                <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.34.13-9.13-1.9-14.36-6.1-3.23-2.64-7.14-7.24-11.72-13.8-6.09-8.7-10.9-18.7-14.44-30-3.54-11.3-5.31-22.18-5.31-32.65 0-14.5 3.54-26.6 10.63-36.3 7.09-9.7 16.14-14.63 27.15-14.79 4.34 0 9.29 1.15 14.86 3.46 5.57 2.3 9.38 3.5 11.43 3.5 1.76 0 5.66-1.25 11.7-3.75 6.04-2.5 11.02-3.65 14.94-3.46 12.18.96 21.6 5.6 28.25 13.9-10.9 6.6-16.2 15.7-15.9 27.3.3 9.1 3.8 16.8 10.5 23.1 4.7 4.5 10.3 7.6 16.8 9.3-2.6 7.6-6.1 15.2-10.5 22.8zM119.22 31.05c0-6.9 2.5-13.5 7.5-19.8 5-6.3 11.3-10.3 18.9-12 0 .9.1 1.7.1 2.5 0 6.8-2.6 13.6-7.8 20.2-5.2 6.6-11.6 10.6-19.2 12.1-.2-1-.5-2-.5-3z" />
              </svg>
              <span>Continuar con Apple ID</span>
            </button>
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

            {errorMsg && (
              <p className="text-xs font-bold text-rose-500 text-center" role="alert">{errorMsg}</p>
            )}
            {infoMsg && (
              <p className="text-xs font-bold text-emerald-600 text-center" role="status">{infoMsg}</p>
            )}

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

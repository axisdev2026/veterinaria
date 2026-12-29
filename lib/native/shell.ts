'use client';

import { isNativeApp, NATIVE_AUTH_REDIRECT } from './platform';
import { createClient } from '@/lib/supabase/client';
import { getRoleHome, isUserRole, resolvePostAuthPath } from '@/lib/auth/roles';

/**
 * Arranque del shell nativo (Capacitor): barra de estado, splash, botón atrás
 * de Android, reanudación desde segundo plano y regreso del OAuth por deep link.
 * En web no hace nada.
 */
export async function setupNativeShell(handlers: { onResume?: () => void } = {}): Promise<() => void> {
  if (!isNativeApp()) return () => undefined;

  const disposers: Array<() => void> = [];

  // Barra de estado clara y splash fuera.
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: false }).catch(() => undefined);
    await StatusBar.setStyle({ style: Style.Dark }).catch(() => undefined);
    await StatusBar.setBackgroundColor({ color: '#0f172a' }).catch(() => undefined);
  } catch {
    // opcional
  }
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => undefined);
  } catch {
    // opcional
  }

  // Botón atrás de Android: navega hacia atrás dentro de la app o sale.
  try {
    const { App } = await import('@capacitor/app');
    const backHandle = await App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack && window.history.length > 1) {
        window.history.back();
      } else if (window.location.pathname.startsWith('/driver')) {
        // En el panel del chofer el botón atrás manda la app al fondo (no cierra sesión).
        void App.minimizeApp().catch(() => undefined);
      } else {
        void App.exitApp();
      }
    });
    disposers.push(() => void backHandle.remove());

    // Al volver del segundo plano: refrescar datos y reanudar audio/eventos.
    const stateHandle = await App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        document.dispatchEvent(new Event('visibilitychange'));
        handlers.onResume?.();
      }
    });
    disposers.push(() => void stateHandle.remove());

    // Deep link de OAuth: com.vet3d.driver://auth/callback?code=...
    const urlHandle = await App.addListener('appUrlOpen', ({ url }) => {
      if (!url) return;
      if (url.startsWith(NATIVE_AUTH_REDIRECT) || url.includes('auth/callback')) {
        // Cerrar la pestaña de Google si sigue abierta.
        void import('@capacitor/browser')
          .then(({ Browser }) => Browser.close().catch(() => undefined))
          .catch(() => undefined);
        void handleNativeAuthCallback(url);
      }
    });
    disposers.push(() => void urlHandle.remove());

    // Si la app se abrió desde un enlace con la app cerrada.
    const launch = await App.getLaunchUrl().catch(() => null);
    if (launch?.url && (launch.url.startsWith(NATIVE_AUTH_REDIRECT) || launch.url.includes('auth/callback'))) {
      void handleNativeAuthCallback(launch.url);
    }
  } catch {
    // opcional
  }

  return () => {
    disposers.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignorar
      }
    });
  };
}

/** Intercambia el código PKCE (o tokens) del deep link por una sesión y entra al panel. */
export async function handleNativeAuthCallback(rawUrl: string): Promise<void> {
  const supabase = createClient();
  try {
    const url = new URL(rawUrl);
    const error = url.searchParams.get('error');
    const errorDescription = url.searchParams.get('error_description');
    if (error) {
      const params = new URLSearchParams({ error: 'oauth', detail: errorDescription || error });
      window.location.replace(`/auth?${params.toString()}`);
      return;
    }

    const code = url.searchParams.get('code');
    if (code) {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        const params = new URLSearchParams({ error: 'oauth', detail: exchangeError.message });
        window.location.replace(`/auth?${params.toString()}`);
        return;
      }
    } else {
      // Flujo implícito (tokens en el hash).
      const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
      const accessToken = hash.get('access_token');
      const refreshToken = hash.get('refresh_token');
      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (sessionError) {
          const params = new URLSearchParams({ error: 'oauth', detail: sessionError.message });
          window.location.replace(`/auth?${params.toString()}`);
          return;
        }
      } else {
        const params = new URLSearchParams({ error: 'oauth', detail: 'No se recibió el código de autorización.' });
        window.location.replace(`/auth?${params.toString()}`);
        return;
      }
    }

    // Resolver el rol para entrar a la pantalla correcta.
    const {
      data: { user },
    } = await supabase.auth.getUser();
    let destination = '/onboarding';
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, onboarding_completed')
        .eq('id', user.id)
        .maybeSingle();
      if (profile && isUserRole(profile.role)) {
        destination = resolvePostAuthPath(
          { role: profile.role, onboarding_completed: Boolean(profile.onboarding_completed) },
          null
        );
      } else {
        // Primer login: crear perfil de cliente si no existe.
        const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
        const fullName =
          (typeof metadata.full_name === 'string' && metadata.full_name) ||
          (typeof metadata.name === 'string' && metadata.name) ||
          user.email?.split('@')[0] ||
          'Cliente';
        await supabase.from('profiles').insert({
          id: user.id,
          email: user.email,
          full_name: fullName,
          role: 'client',
        });
        destination = '/onboarding';
      }
      if (!isUserRole(profile?.role) && !destination) destination = getRoleHome('client');
    }
    window.location.replace(destination);
  } catch (err) {
    const params = new URLSearchParams({
      error: 'oauth',
      detail: err instanceof Error ? err.message : 'No se pudo completar el inicio de sesión.',
    });
    window.location.replace(`/auth?${params.toString()}`);
  }
}

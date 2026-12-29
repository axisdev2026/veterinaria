import { Capacitor } from '@capacitor/core';

/** True solo cuando la web corre dentro del shell nativo Android/iOS (Capacitor). */
export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function nativePlatform(): 'android' | 'ios' | 'web' {
  if (typeof window === 'undefined') return 'web';
  try {
    const p = Capacitor.getPlatform();
    if (p === 'android' || p === 'ios') return p;
  } catch {
    // plataforma desconocida
  }
  return 'web';
}

export const NATIVE_AUTH_REDIRECT = 'com.vet3d.driver://auth/callback';

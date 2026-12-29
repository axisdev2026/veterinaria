'use client';

import { useEffect } from 'react';
import { setupNativeShell } from '@/lib/native/shell';

/**
 * Monta el puente nativo una sola vez en toda la app (layout raíz).
 * En web es un no-op.
 */
export default function NativeBridge() {
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    void setupNativeShell({
      onResume: () => {
        // Los contextos escuchan 'visibilitychange'; además avisamos con un evento propio.
        window.dispatchEvent(new Event('vet3d:resume'));
      },
    }).then((fn) => {
      if (cancelled) fn();
      else cleanup = fn;
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);
  return null;
}

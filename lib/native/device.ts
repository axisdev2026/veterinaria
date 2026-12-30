'use client';

import { registerPlugin } from '@capacitor/core';
import type {
  BackgroundGeolocationPlugin,
  CallbackError,
  Location as BackgroundLocation,
} from '@capacitor-community/background-geolocation';
import { isNativeApp, nativePlatform } from './platform';

const BackgroundGeolocation = registerPlugin<BackgroundGeolocationPlugin>('BackgroundGeolocation');

export interface DevicePosition {
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  updatedAt: string;
}

/** Precisión máxima aceptable (lecturas WiFi/IP por arriba de esto se descartan). */
export const ACCURACY_MAX_M = 200;

function toFinite(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * GPS de alta precisión para el chofer.
 * - En la app nativa usa BackgroundGeolocation (sigue reportando con la
 *   pantalla apagada / app en segundo plano) y cae a @capacitor/geolocation si
 *   el servicio en segundo plano no está disponible.
 * - En web usa navigator.geolocation.watchPosition.
 * Regresa una función para detener el rastreo.
 */
export async function startDevicePositionWatch(handlers: {
  onPosition: (pos: DevicePosition) => void;
  onError: (kind: 'denied' | 'error', message: string) => void;
  /** En nativo usa el servicio en segundo plano del chofer; false = solo primer plano. */
  background?: boolean;
}): Promise<() => void> {
  const { onPosition, onError } = handlers;
  const useBackground = handlers.background !== false;

  const emit = (raw: {
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    speed?: number | null;
    heading?: number | null;
    bearing?: number | null;
  }) => {
    const lat = toFinite(raw.latitude);
    const lng = toFinite(raw.longitude);
    if (lat == null || lng == null) return;
    const accuracy = toFinite(raw.accuracy);
    // Lecturas imprecisas (torre/WiFi) no se publican al mapa.
    if (accuracy != null && accuracy > ACCURACY_MAX_M) return;
    const heading = toFinite(raw.heading) ?? toFinite(raw.bearing);
    const speed = toFinite(raw.speed);
    onPosition({
      lat,
      lng,
      heading: heading != null ? heading : null,
      speed: speed != null ? Math.max(0, speed) : null,
      accuracy,
      updatedAt: new Date().toISOString(),
    });
  };

  if (isNativeApp() && useBackground) {
    // 1) Servicio en segundo plano (Android foreground service).
    try {
      const watcherId = await BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: 'Vet3D Chofer en servicio',
          backgroundMessage: 'Compartiendo tu ubicación con el cliente y la clínica.',
          requestPermissions: true,
          stale: false,
          distanceFilter: 5,
        },
        (location?: BackgroundLocation, error?: CallbackError) => {
          if (error) {
            if (error.code === 'NOT_AUTHORIZED' || error.code === 'PERMISSION_DENIED') {
              onError('denied', 'Permiso de ubicación denegado. Actívalo en ajustes para compartir tu ubicación.');
            } else {
              onError('error', 'No se pudo obtener tu ubicación GPS.');
            }
            return;
          }
          if (location) {
            emit({
              latitude: location.latitude,
              longitude: location.longitude,
              accuracy: location.accuracy,
              speed: location.speed,
              heading: location.bearing,
            });
          }
        }
      );
      return () => {
        void BackgroundGeolocation.removeWatcher({ id: watcherId }).catch(() => undefined);
      };
    } catch {
      // Continúa con el plugin de geolocalización en primer plano.
    }

    // 2) Respaldo: @capacitor/geolocation.
    try {
      const { Geolocation } = await import('@capacitor/geolocation');
      const perm = await Geolocation.requestPermissions({ permissions: ['location'] }).catch(() => null);
      if (perm && perm.location === 'denied') {
        onError('denied', 'Permiso de ubicación denegado. Actívalo en ajustes para compartir tu ubicación.');
      }
      const id = await Geolocation.watchPosition(
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 },
        (position, err) => {
          if (err) {
            if (err.code === 'NOT_AUTHORIZED' || err.code === 'PERMISSION_DENIED') {
              onError('denied', 'Permiso de ubicación denegado. Actívalo en ajustes para compartir tu ubicación.');
            } else {
              onError('error', 'No se pudo obtener tu ubicación. Revisa tu señal GPS.');
            }
            return;
          }
          if (position) {
            emit({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
              speed: position.coords.speed,
              heading: position.coords.heading,
            });
          }
        }
      );
      return () => {
        void Geolocation.clearWatch({ id }).catch(() => undefined);
      };
    } catch {
      // Cae al navegador como último recurso.
    }
  }

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    onError('error', 'Este dispositivo no soporta geolocalización.');
    return () => undefined;
  }

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      emit({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        speed: position.coords.speed,
        heading: position.coords.heading,
      });
    },
    (err) => {
      if (err.code === err.PERMISSION_DENIED) {
        onError('denied', 'Permiso de ubicación denegado. Actívalo para compartir tu ubicación.');
      } else {
        onError('error', 'No se pudo obtener tu ubicación. Revisa tu señal GPS.');
      }
    },
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 }
  );

  return () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchId);
    }
  };
}

// ── Notificaciones locales nativas ───────────────────────────────────────────

let channelReady = false;

export async function ensureNotificationChannel(): Promise<void> {
  if (!isNativeApp() || channelReady) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    if (nativePlatform() === 'android') {
      await LocalNotifications.createChannel({
        id: 'traslados',
        name: 'Traslados asignados',
        description: 'Alertas de nuevos traslados para el chofer',
        importance: 5,
        visibility: 1,
        vibration: true,
      });
    }
    channelReady = true;
  } catch {
    // Sin canal: se intentará de nuevo al mostrar la notificación.
  }
}

export type NativeNotifPermission = 'default' | 'granted' | 'denied' | 'unsupported';

export async function currentNotificationPermission(): Promise<NativeNotifPermission> {
  if (isNativeApp()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const status = await LocalNotifications.checkPermissions();
      return status.display === 'granted' ? 'granted' : status.display === 'denied' ? 'denied' : 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission === 'granted'
    ? 'granted'
    : Notification.permission === 'denied'
    ? 'denied'
    : 'default';
}

export async function requestNotificationPermission(): Promise<NativeNotifPermission> {
  if (isNativeApp()) {
    try {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const status = await LocalNotifications.requestPermissions();
      return status.display === 'granted' ? 'granted' : status.display === 'denied' ? 'denied' : 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof Notification === 'undefined') return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

let nextNotificationId = 4100;

export async function showLocalNotification(title: string, body: string): Promise<void> {
  if (isNativeApp()) {
    try {
      await ensureNotificationChannel();
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') return;
      const id = nextNotificationId++;
      await LocalNotifications.schedule({
        notifications: [
          {
            id,
            title,
            body,
            channelId: 'traslados',
            sound: 'default',
            schedule: { at: new Date(Date.now() + 150) },
            extra: { source: 'vet3d-driver' },
          },
        ],
      });
    } catch {
      // La notificación es opcional.
    }
    return;
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag: 'driver-trip' });
    } catch {
      // La notificación del navegador es opcional.
    }
  }
}

/** Vibración nativa para alertas (con respaldo de navigator.vibrate en web). */
export async function vibrateAlert(pattern: 'assignment' | 'confirm' = 'assignment'): Promise<void> {
  if (isNativeApp()) {
    try {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (pattern === 'confirm') {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } else {
        await Haptics.notification({ type: NotificationType.Warning });
        await new Promise((resolve) => setTimeout(resolve, 250));
        await Haptics.notification({ type: NotificationType.Warning });
      }
      return;
    } catch {
      // sigue con el respaldo web
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern === 'confirm' ? 80 : [220, 120, 220]);
    } catch {
      // La vibración es opcional.
    }
  }
}

// ── Enlaces externos (tel:, WhatsApp, Google Maps, OAuth) ────────────────────

export async function openExternalUrl(url: string): Promise<void> {
  if (isNativeApp() && /^https?:/i.test(url)) {
    try {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url });
      return;
    } catch {
      // cae a window.open
    }
  }
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

// ── Cámara nativa para la foto del chofer ────────────────────────────────────

/**
 * Toma/selecciona una foto con la cámara nativa y la devuelve como File
 * (lista para `uploadImage`). En web regresa null para usar el input normal.
 */
export async function pickNativePhoto(): Promise<File | null> {
  if (!isNativeApp()) return null;
  try {
    const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
    const photo = await Camera.getPhoto({
      quality: 82,
      width: 1024,
      allowEditing: true,
      resultType: CameraResultType.Uri,
      source: CameraSource.Prompt,
      promptLabelHeader: 'Foto del chofer',
      promptLabelPhoto: 'Elegir de la galería',
      promptLabelPicture: 'Tomar foto',
      promptLabelCancel: 'Cancelar',
    });
    const webPath = photo.webPath || photo.path;
    if (!webPath) return null;
    const res = await fetch(webPath);
    const blob = await res.blob();
    const ext = blob.type === 'image/png' ? 'png' : 'jpg';
    return new File([blob], `chofer-${Date.now()}.${ext}`, {
      type: blob.type || 'image/jpeg',
    });
  } catch {
    // Usuario canceló o sin permiso de cámara.
    return null;
  }
}

/** Mantiene la pantalla encendida durante el servicio (web Wake Lock). */
export function useScreenWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

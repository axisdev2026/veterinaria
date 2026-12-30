import { isNativeApp, nativePlatform } from './platform';
import type { MedicationReminder } from '@/lib/operations/types';

let channelReady = false;

function hashId(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 100000 + 5000;
}

export async function ensureClientChannel(): Promise<void> {
  if (!isNativeApp() || channelReady) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    if (nativePlatform() === 'android') {
      await LocalNotifications.createChannel({
        id: 'recordatorios',
        name: 'Avisos y recordatorios',
        description: 'Citas, pedidos, vacunas y medicamentos de tus mascotas',
        importance: 5,
        visibility: 1,
        vibration: true,
      });
    }
    channelReady = true;
  } catch {
    // Se reintenta en la próxima notificación.
  }
}

/** Muestra un aviso del sistema (local/nativo o notificación web si está permitida). */
export async function showClientNotification(
  title: string,
  body: string,
  extra?: Record<string, unknown>
): Promise<void> {
  if (isNativeApp()) {
    try {
      await ensureClientChannel();
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const status = await LocalNotifications.checkPermissions();
      if (status.display !== 'granted') return;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: hashId(`${title}:${body}:${Date.now()}`),
            title,
            body,
            channelId: 'recordatorios',
            sound: 'default',
            schedule: { at: new Date(Date.now() + 250) },
            extra: { source: 'vet3d-client', ...(extra ?? {}) },
          },
        ],
      });
    } catch {
      // El aviso es opcional.
    }
    return;
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification(title, { body, tag: 'vet3d-client', icon: '/icon-192.png' });
    } catch {
      // Notificación web opcional.
    }
  }
}

/** Programa o reemplaza el recordatorio diario de un medicamento en el dispositivo. */
export async function scheduleMedicationNotification(reminder: MedicationReminder): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await ensureClientChannel();
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const status = await LocalNotifications.checkPermissions();
    if (status.display !== 'granted') return;
    const [hour, minute] = reminder.reminder_time.split(':').map((n) => Number(n) || 0);
    const id = hashId(`med:${reminder.id}`);
    await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => undefined);
    if (!reminder.active) return;
    const now = new Date();
    const next = new Date();
    next.setHours(hour, minute, 0, 0);
    if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
    const endAt = reminder.end_date ? new Date(`${reminder.end_date}T23:59:59`) : null;
    if (endAt && next.getTime() > endAt.getTime()) return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: 'Recordatorio de medicamento',
          body: `${reminder.medication_name}${reminder.dosage ? ` · ${reminder.dosage}` : ''}`,
          channelId: 'recordatorios',
          sound: 'default',
          schedule: { on: { hour, minute }, repeats: true },
          extra: { source: 'vet3d-med', reminderId: reminder.id, petId: reminder.pet_id },
        },
      ],
    });
  } catch {
    // Sin permisos o plugin no disponible.
  }
}

export async function cancelMedicationNotification(reminderId: string): Promise<void> {
  if (!isNativeApp()) return;
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: hashId(`med:${reminderId}`) }] });
  } catch {
    // Opcional.
  }
}

/** Programa un aviso puntual para una fecha (vacuna, desparasitación, cita). */
export async function scheduleDateNotification(input: {
  id: string;
  title: string;
  body: string;
  dateISO: string;
  hour?: number;
  minute?: number;
}): Promise<void> {
  if (!isNativeApp()) return;
  try {
    await ensureClientChannel();
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const status = await LocalNotifications.checkPermissions();
    if (status.display !== 'granted') return;
    const at = new Date(`${input.dateISO}T${String(input.hour ?? 9).padStart(2, '0')}:${String(input.minute ?? 0).padStart(2, '0')}:00`);
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashId(input.id),
          title: input.title,
          body: input.body,
          channelId: 'recordatorios',
          sound: 'default',
          schedule: { at },
          extra: { source: 'vet3d-date', ref: input.id },
        },
      ],
    });
  } catch {
    // Opcional.
  }
}

export async function shareOrCopyLink(input: { title: string; text?: string; url: string }): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title: input.title, text: input.text, url: input.url });
      return 'shared';
    }
  } catch (err) {
    // Usuario canceló: no intentar copiar.
    if (err instanceof DOMException && err.name === 'AbortError') return 'failed';
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(input.url);
      return 'copied';
    }
  } catch {
    // cae al respaldo
  }
  return 'failed';
}

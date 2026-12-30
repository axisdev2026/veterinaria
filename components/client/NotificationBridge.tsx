'use client';

import { useEffect, useRef } from 'react';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { showClientNotification, scheduleMedicationNotification } from '@/lib/native/clientNotify';
import { vibrateAlert } from '@/lib/native/device';
import { isNativeApp } from '@/lib/native/platform';

/**
 * Puente de avisos del cliente:
 * - Convierte notificaciones nuevas en notificaciones locales/navegador.
 * - Sincroniza recordatorios diarios de medicamentos con el dispositivo.
 */
export default function NotificationBridge() {
  const { profile, notifications, notificationsLoading } = useOperations();
  const initialised = useRef(false);
  const seen = useRef<Set<string>>(new Set());
  const medsSynced = useRef(false);

  useEffect(() => {
    if (notificationsLoading) return;
    if (!initialised.current) {
      notifications.forEach((n) => seen.current.add(n.id));
      initialised.current = true;
      return;
    }
    for (const n of notifications) {
      if (seen.current.has(n.id)) continue;
      seen.current.add(n.id);
      if (n.source !== 'notification' || n.read_at) continue;
      const createdAt = new Date(n.created_at).getTime();
      if (Number.isFinite(createdAt) && Date.now() - createdAt > 5 * 60 * 1000) continue;
      void showClientNotification(n.title, n.body ?? '', { kind: n.kind, link: n.link ?? undefined });
      if (!n.link?.startsWith('/client/tracking/') && n.kind !== 'message') {
        void vibrateAlert('confirm');
      }
    }
  }, [notifications, notificationsLoading]);

  useEffect(() => {
    if (!profile || medsSynced.current) return;
    medsSynced.current = true;
    (async () => {
      try {
        const prefs = await api.fetchNotificationPreferences();
        if (!prefs.push_enabled || !prefs.reminders_enabled) return;
        const meds = await api.fetchMedicationReminders();
        const active = meds.filter((m) => m.active);
        await Promise.all(active.map((m) => scheduleMedicationNotification(m)));
      } catch {
        // Los recordatorios son opcionales.
      }
    })();
  }, [profile]);

  useEffect(() => {
    if (!profile || !isNativeApp()) return;
    // Registra un identificador del dispositivo para futuras notificaciones push.
    (async () => {
      try {
        const prefs = await api.fetchNotificationPreferences();
        if (!prefs.push_enabled) return;
        let deviceKey = localStorage.getItem('vet3d:device-key');
        if (!deviceKey) {
          deviceKey = `dev-${crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`}`;
          localStorage.setItem('vet3d:device-key', deviceKey);
        }
        await api.registerPushToken({
          token: `${deviceKey}:${profile.id}`,
          platform: 'android',
          device_label: 'App Vet3D cliente',
        });
      } catch {
        // El token es opcional.
      }
    })();
  }, [profile]);

  return null;
}

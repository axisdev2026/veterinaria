'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import * as api from './api';
import type {
  AppointmentLocationType,
  AppointmentStatus,
  Branch,
  CreateAppointmentInput,
  FeedAppointment,
  NotificationItem,
  ProfileLite,
  ServiceCatalogItem,
  StaffMember,
} from './types';

interface OperationsContextValue {
  profile: ProfileLite | null;
  profileLoading: boolean;
  feed: FeedAppointment[];
  feedLoading: boolean;
  feedError: string | null;
  branches: Branch[];
  services: ServiceCatalogItem[];
  staff: StaffMember[];
  catalogLoading: boolean;
  notifications: NotificationItem[];
  reminders: NotificationItem[];
  notificationsLoading: boolean;
  refreshFeed: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshAll: () => Promise<void>;
  createNewAppointment: (input: CreateAppointmentInput) => Promise<string>;
  setStatus: (id: string, status: AppointmentStatus, note?: string | null) => Promise<void>;
  assignDriver: (id: string, driverId: string) => Promise<void>;
  assignStaff: (id: string, staffId: string) => Promise<void>;
  changeModality: (id: string, target: AppointmentLocationType, distanceKm?: number | null) => Promise<void>;
  sendTracking: (id: string, lat: number, lng: number) => Promise<void>;
  reschedule: (id: string, scheduledDate: string, startTime: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const OperationsContext = createContext<OperationsContextValue | null>(null);

export function OperationsProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileLite | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [feed, setFeed] = useState<FeedAppointment[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reminders, setReminders] = useState<NotificationItem[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const catalogTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshFeed = useCallback(async () => {
    try {
      const data = await api.fetchAppointmentsFeed();
      setFeed(data);
      setFeedError(null);
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'No se pudieron cargar las citas.');
    } finally {
      setFeedLoading(false);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    try {
      const [b, s, st] = await Promise.all([
        api.fetchBranches(),
        api.fetchServices(),
        api.fetchStaffDirectory(),
      ]);
      setBranches(b);
      setServices(s);
      setStaff(st);
    } catch {
      // El catálogo es no crítico; los errores se muestran en cada flujo.
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await api.fetchNotificationsCenter();
      setNotifications(data.notifications);
      setReminders(data.reminders);
    } catch {
      // Los avisos no bloquean la operación principal.
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshFeed(), refreshCatalog(), refreshNotifications()]);
  }, [refreshFeed, refreshCatalog, refreshNotifications]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await api.fetchMyProfile();
        if (active) setProfile(p);
      } catch {
        if (active) setProfile(null);
      } finally {
        if (active) setProfileLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    refreshFeed();
    refreshCatalog();
    refreshNotifications();
    const interval = setInterval(() => {
      void refreshNotifications();
    }, 120000);
    return () => clearInterval(interval);
  }, [profile, refreshFeed, refreshCatalog, refreshNotifications]);

  // Realtime: refresca el feed y los avisos cuando cambian citas, rastreo o expedientes.
  useEffect(() => {
    if (!profile) return;
    const supabase = createClient();
    const scheduleRefresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        void refreshFeed();
      }, 350);
    };
    const scheduleNotify = () => {
      if (notifyTimer.current) clearTimeout(notifyTimer.current);
      notifyTimer.current = setTimeout(() => {
        void refreshNotifications();
      }, 350);
    };
    const scheduleCatalog = () => {
      if (catalogTimer.current) clearTimeout(catalogTimer.current);
      catalogTimer.current = setTimeout(() => {
        void refreshCatalog();
      }, 350);
    };
    const scheduleBoth = () => {
      scheduleRefresh();
      scheduleNotify();
    };

    const channel = supabase
      .channel(`ops-realtime-${profile.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services_catalog' }, scheduleCatalog)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, scheduleCatalog)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, scheduleBoth)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tracking_sessions' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointment_services' }, scheduleBoth)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointment_status_history' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consultations' }, scheduleBoth)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prescriptions' }, scheduleBoth)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pet_vaccines' }, scheduleBoth)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pet_dewormings' }, scheduleBoth)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        scheduleNotify
      )
      .subscribe();

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      if (notifyTimer.current) clearTimeout(notifyTimer.current);
      if (catalogTimer.current) clearTimeout(catalogTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [profile, refreshFeed, refreshNotifications, refreshCatalog]);

  const createNewAppointment = useCallback(
    async (input: CreateAppointmentInput) => {
      const id = await api.createAppointment(input);
      await Promise.all([refreshFeed(), refreshNotifications()]);
      return id;
    },
    [refreshFeed, refreshNotifications]
  );

  const setStatus = useCallback(
    async (id: string, status: AppointmentStatus, note?: string | null) => {
      await api.updateAppointmentStatus(id, status, note);
      await Promise.all([refreshFeed(), refreshNotifications()]);
    },
    [refreshFeed, refreshNotifications]
  );

  const assignDriver = useCallback(
    async (id: string, driverId: string) => {
      await api.assignAppointmentDriver(id, driverId);
      await Promise.all([refreshFeed(), refreshNotifications()]);
    },
    [refreshFeed, refreshNotifications]
  );

  const assignStaff = useCallback(
    async (id: string, staffId: string) => {
      await api.assignAppointmentStaff(id, staffId);
      await Promise.all([refreshFeed(), refreshNotifications()]);
    },
    [refreshFeed, refreshNotifications]
  );

  const changeModality = useCallback(
    async (id: string, target: AppointmentLocationType, distanceKm?: number | null) => {
      await api.switchAppointmentModality(id, target, distanceKm);
      await Promise.all([refreshFeed(), refreshNotifications()]);
    },
    [refreshFeed, refreshNotifications]
  );

  const sendTracking = useCallback(
    async (id: string, lat: number, lng: number) => {
      await api.updateDriverTracking(id, lat, lng);
      await refreshFeed();
    },
    [refreshFeed]
  );

  const reschedule = useCallback(
    async (id: string, scheduledDate: string, startTime: string) => {
      await api.rescheduleAppointment(id, scheduledDate, startTime);
      await Promise.all([refreshFeed(), refreshNotifications()]);
    },
    [refreshFeed, refreshNotifications]
  );

  const markNotificationRead = useCallback(async (id: string) => {
    const now = new Date().toISOString();
    setNotifications((prev) =>
      prev.map((n) => (n.id === id && !n.read_at ? { ...n, read_at: now } : n))
    );
    try {
      await api.markNotificationRead(id);
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  const markAllNotificationsRead = useCallback(async () => {
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: now })));
    try {
      await api.markAllNotificationsRead();
    } catch {
      await refreshNotifications();
    }
  }, [refreshNotifications]);

  const value = useMemo<OperationsContextValue>(
    () => ({
      profile,
      profileLoading,
      feed,
      feedLoading,
      feedError,
      branches,
      services,
      staff,
      catalogLoading,
      notifications,
      reminders,
      notificationsLoading,
      refreshFeed,
      refreshCatalog,
      refreshNotifications,
      refreshAll,
      createNewAppointment,
      setStatus,
      assignDriver,
      assignStaff,
      changeModality,
      sendTracking,
      reschedule,
      markNotificationRead,
      markAllNotificationsRead,
    }),
    [
      profile,
      profileLoading,
      feed,
      feedLoading,
      feedError,
      branches,
      services,
      staff,
      catalogLoading,
      notifications,
      reminders,
      notificationsLoading,
      refreshFeed,
      refreshCatalog,
      refreshNotifications,
      refreshAll,
      createNewAppointment,
      setStatus,
      assignDriver,
      assignStaff,
      changeModality,
      sendTracking,
      reschedule,
      markNotificationRead,
      markAllNotificationsRead,
    ]
  );

  return <OperationsContext.Provider value={value}>{children}</OperationsContext.Provider>;
}

export function useOperations(): OperationsContextValue {
  const ctx = useContext(OperationsContext);
  if (!ctx) {
    throw new Error('useOperations debe usarse dentro de <OperationsProvider>.');
  }
  return ctx;
}

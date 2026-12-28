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
  refreshFeed: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  refreshAll: () => Promise<void>;
  createNewAppointment: (input: CreateAppointmentInput) => Promise<string>;
  setStatus: (id: string, status: AppointmentStatus, note?: string | null) => Promise<void>;
  assignDriver: (id: string, driverId: string) => Promise<void>;
  assignStaff: (id: string, staffId: string) => Promise<void>;
  changeModality: (id: string, target: AppointmentLocationType) => Promise<void>;
  sendTracking: (id: string, lat: number, lng: number) => Promise<void>;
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
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshFeed(), refreshCatalog()]);
  }, [refreshFeed, refreshCatalog]);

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
  }, [profile, refreshFeed, refreshCatalog]);

  // Realtime: refresca el feed cuando cambian citas, rastreo o expedientes.
  useEffect(() => {
    if (!profile) return;
    const supabase = createClient();
    const scheduleRefresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        void refreshFeed();
      }, 350);
    };

    const channel = supabase
      .channel(`ops-realtime-${profile.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tracking_sessions' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointment_services' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointment_status_history' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consultations' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'prescriptions' }, scheduleRefresh)
      .subscribe();

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      void supabase.removeChannel(channel);
    };
  }, [profile, refreshFeed]);

  const createNewAppointment = useCallback(
    async (input: CreateAppointmentInput) => {
      const id = await api.createAppointment(input);
      await refreshFeed();
      return id;
    },
    [refreshFeed]
  );

  const setStatus = useCallback(
    async (id: string, status: AppointmentStatus, note?: string | null) => {
      await api.updateAppointmentStatus(id, status, note);
      await refreshFeed();
    },
    [refreshFeed]
  );

  const assignDriver = useCallback(
    async (id: string, driverId: string) => {
      await api.assignAppointmentDriver(id, driverId);
      await refreshFeed();
    },
    [refreshFeed]
  );

  const assignStaff = useCallback(
    async (id: string, staffId: string) => {
      await api.assignAppointmentStaff(id, staffId);
      await refreshFeed();
    },
    [refreshFeed]
  );

  const changeModality = useCallback(
    async (id: string, target: AppointmentLocationType) => {
      await api.switchAppointmentModality(id, target);
      await refreshFeed();
    },
    [refreshFeed]
  );

  const sendTracking = useCallback(
    async (id: string, lat: number, lng: number) => {
      await api.updateDriverTracking(id, lat, lng);
      await refreshFeed();
    },
    [refreshFeed]
  );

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
      refreshFeed,
      refreshCatalog,
      refreshAll,
      createNewAppointment,
      setStatus,
      assignDriver,
      assignStaff,
      changeModality,
      sendTracking,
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
      refreshFeed,
      refreshCatalog,
      refreshAll,
      createNewAppointment,
      setStatus,
      assignDriver,
      assignStaff,
      changeModality,
      sendTracking,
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

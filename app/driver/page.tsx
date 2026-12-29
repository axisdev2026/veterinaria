'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { Marker, Polyline } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { PetImage } from '@/components/ui/PetImage';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import ChatTraslado from '@/components/chat/ChatTraslado';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  fetchDrivingRoute,
  formatRouteDistance,
  formatRouteEta,
  movedKm,
  type DrivingRoute,
  type RoutePoint,
} from '@/lib/operations/route';
import {
  playAssignmentAlert,
  playSoftConfirmation,
  unlockAlertAudio,
} from '@/lib/notifications/alertSound';
import {
  currentNotificationPermission,
  ensureNotificationChannel,
  pickNativePhoto,
  requestNotificationPermission as requestDeviceNotificationPermission,
  showLocalNotification,
  startDevicePositionWatch,
  vibrateAlert,
} from '@/lib/native/device';
import { isNativeApp } from '@/lib/native/platform';
import { openExternalUrl } from '@/lib/native/device';
import { Compass } from 'lucide-react';
import dynamic from 'next/dynamic';
import { Linea, MarcadorSvg } from '@/components/mapa/PiezasMapa';
import {
  svgPinClinica,
  svgPinDomicilio,
  svgVehiculoRumbo,
  useWakeLock,
} from '@/lib/operations/tracking';

const MapaNavegacion = dynamic(() => import('@/components/driver/MapaNavegacion'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[90] bg-slate-950 flex items-center justify-center text-white">
      <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
    </div>
  ),
});
import { createClient } from '@/lib/supabase/client';
import { uploadImage } from '@/lib/storage/uploadImage';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
  type FeedAppointment,
} from '@/lib/operations/types';
import {
  AlertCircle,
  Bell,
  BellRing,
  Building2,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Home,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Pencil,
  Phone,
  PlayCircle,
  Power,
  RefreshCw,
  Save,
  ShieldCheck,
  User,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';

const DRIVER_ACTIVE_STATUSES: AppointmentStatus[] = [
  'driver_assigned',
  'in_transit',
  'arrived_at_home',
  'picked_up',
  'arrived_at_clinic',
];

const DRIVER_STEP_FLOW: AppointmentStatus[] = [
  'driver_assigned',
  'in_transit',
  'arrived_at_home',
  'picked_up',
  'arrived_at_clinic',
];

const NEXT_STEP: Partial<
  Record<AppointmentStatus, { status: AppointmentStatus; label: string; helper: string }>
> = {
  driver_assigned: {
    status: 'in_transit',
    label: 'Iniciar traslado',
    helper: 'Voy en camino al domicilio',
  },
  in_transit: {
    status: 'arrived_at_home',
    label: 'Llegué al domicilio',
    helper: 'Ya estoy en el domicilio del cliente',
  },
  arrived_at_home: {
    status: 'picked_up',
    label: 'Mascota recogida',
    helper: 'La mascota ya va a bordo',
  },
  picked_up: {
    status: 'arrived_at_clinic',
    label: 'Llegué a la clínica',
    helper: 'Mascota entregada en sucursal',
  },
};

interface GeoPosition {
  lat: number;
  lng: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  updatedAt: string;
}

function isTrackableStatus(status: AppointmentStatus): boolean {
  return ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(status);
}

function isBusyStatus(status: AppointmentStatus): boolean {
  return ['in_transit', 'arrived_at_home', 'picked_up'].includes(status);
}

function statusPriority(status: AppointmentStatus): number {
  if (status === 'in_transit') return 0;
  if (status === 'arrived_at_home') return 1;
  if (status === 'picked_up') return 2;
  if (status === 'arrived_at_clinic') return 3;
  if (status === 'driver_assigned') return 4;
  return 9;
}

function sortActiveTrips(a: FeedAppointment, b: FeedAppointment) {
  const pa = statusPriority(a.status);
  const pb = statusPriority(b.status);
  if (pa !== pb) return pa - pb;
  return `${a.scheduled_date}T${a.scheduled_start_time}`.localeCompare(
    `${b.scheduled_date}T${b.scheduled_start_time}`
  );
}

function DriverContent() {
  const router = useRouter();
  const {
    profile,
    profileLoading,
    feed,
    feedLoading,
    feedError,
    refreshFeed,
    setStatus,
    acceptDriverAssignment,
    rejectDriverAssignment,
    setDriverAvailability,
    updateDriverProfile,
    sendTracking,
  } = useOperations();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [alertTripId, setAlertTripId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [online, setOnline] = useState(false);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [onlineWarning, setOnlineWarning] = useState<string | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [myPos, setMyPos] = useState<GeoPosition | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'active' | 'denied' | 'error'>(
    'idle'
  );
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<
    'default' | 'granted' | 'denied' | 'unsupported'
  >('default');
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Edición de datos y foto del chofer
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileVehicle, setProfileVehicle] = useState('');
  const [profilePlate, setProfilePlate] = useState('');
  const [profilePhotoFile, setProfilePhotoFile] = useState<File | null>(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [navOpen, setNavOpen] = useState(false);
  const [navMuted, setNavMuted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const chatOpenRef = useRef(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  const stopWatchRef = useRef<(() => void) | null>(null);
  const watchTokenRef = useRef(0);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const myPosRef = useRef<GeoPosition | null>(null);
  const seenAssignmentsRef = useRef<Set<string>>(new Set());
  const routeMetaRef = useRef<{ key: string; origin: RoutePoint | null; at: number }>({
    key: '',
    origin: null,
    at: 0,
  });
  const routeRequestIdRef = useRef(0);

  useEffect(() => {
    myPosRef.current = myPos;
  }, [myPos]);

  // Mantiene la pantalla encendida mientras está en servicio.
  useWakeLock(online);

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) setChatUnread(0);
  }, [chatOpen]);

  const myAppointments = useMemo(() => {
    if (!profile) return [];
    return feed.filter((a) => a.assigned_driver_id === profile.id);
  }, [feed, profile]);

  const activeTrips = useMemo(
    () => myAppointments.filter((a) => DRIVER_ACTIVE_STATUSES.includes(a.status)).sort(sortActiveTrips),
    [myAppointments]
  );

  const unacceptedTrips = useMemo(
    () =>
      activeTrips.filter(
        (t) => t.status === 'driver_assigned' && !t.driver_accepted_at
      ),
    [activeTrips]
  );

  const acceptedTrips = useMemo(
    () =>
      activeTrips.filter(
        (t) => t.driver_accepted_at != null || t.status !== 'driver_assigned'
      ),
    [activeTrips]
  );

  const currentTrip = useMemo(() => {
    if (selectedId) {
      const found = acceptedTrips.find((t) => t.id === selectedId);
      if (found) return found;
    }
    return acceptedTrips[0] ?? null;
  }, [acceptedTrips, selectedId]);

  const displayTrip = currentTrip ?? unacceptedTrips[0] ?? null;

  const alertTrip = useMemo(
    () => (alertTripId ? unacceptedTrips.find((t) => t.id === alertTripId) ?? null : null),
    [alertTripId, unacceptedTrips]
  );

  // Avisa al chofer cuando el cliente escribe en el chat del traslado activo.
  useEffect(() => {
    if (!currentTrip?.id || !profile?.id) return undefined;
    setChatUnread(0);
    const supabase = createClient();
    const canal = supabase
      .channel(`driver-chat-${currentTrip.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointment_messages',
          filter: `appointment_id=eq.${currentTrip.id}`,
        },
        (payload) => {
          const msg = payload.new as api.AppointmentMessage;
          if (!msg?.id || msg.sender_id === profile.id) return;
          if (chatOpenRef.current) return;
          setChatUnread((n) => n + 1);
          void vibrateAlert('confirm');
          void showLocalNotification('Nuevo mensaje del cliente', msg.body.slice(0, 140));
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [currentTrip?.id, profile?.id]);

  const recentCompleted = useMemo(
    () =>
      myAppointments
        .filter((a) => a.status === 'completed')
        .sort((a, b) => {
          const ta = a.completed_at ?? `${a.scheduled_date}T${a.scheduled_start_time}`;
          const tb = b.completed_at ?? `${b.scheduled_date}T${b.scheduled_start_time}`;
          return tb.localeCompare(ta);
        })
        .slice(0, 4),
    [myAppointments]
  );

  const today = api.todayLocalISO();
  const completedToday = useMemo(
    () =>
      myAppointments.filter((a) => {
        if (a.status !== 'completed') return false;
        if (a.completed_at) {
          const d = new Date(a.completed_at);
          if (!Number.isNaN(d.getTime())) {
            const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
              d.getDate()
            ).padStart(2, '0')}`;
            return iso === today;
          }
        }
        return a.scheduled_date === today;
      }).length,
    [myAppointments, today]
  );

  const startGps = useCallback(() => {
    const token = ++watchTokenRef.current;
    stopWatchRef.current?.();
    stopWatchRef.current = null;
    setGpsStatus('requesting');
    setGpsMessage('Solicitando permiso de ubicación...');
    void startDevicePositionWatch({
      onPosition: (pos) => {
        const next: GeoPosition = {
          lat: pos.lat,
          lng: pos.lng,
          heading: pos.heading,
          speed: pos.speed,
          accuracy: pos.accuracy,
          updatedAt: pos.updatedAt,
        };
        myPosRef.current = next;
        setMyPos(next);
        setGpsStatus('active');
        setGpsMessage('GPS activo · ubicación compartida en tiempo real.');
        setTrackingError(null);
      },
      onError: (kind, message) => {
        setGpsStatus(kind === 'denied' ? 'denied' : 'error');
        setGpsMessage(message);
      },
    })
      .then((stop) => {
        if (token !== watchTokenRef.current) {
          stop();
          return;
        }
        stopWatchRef.current = stop;
      })
      .catch(() => {
        if (token === watchTokenRef.current) {
          setGpsStatus('error');
          setGpsMessage('No se pudo iniciar el GPS del dispositivo.');
        }
      });
  }, []);

  const stopGps = useCallback(() => {
    watchTokenRef.current += 1;
    stopWatchRef.current?.();
    stopWatchRef.current = null;
    setGpsStatus('idle');
    setGpsMessage(null);
  }, []);

  useEffect(() => {
    void currentNotificationPermission().then(setNotifPermission);
    void ensureNotificationChannel();
  }, []);

  // Cargar estado en línea guardado
  useEffect(() => {
    let active = true;
    api
      .fetchMyDriverStatus()
      .then((st) => {
        if (!active || !st) return;
        if (st.current_lat != null && st.current_lng != null) {
          const pos: GeoPosition = {
            lat: st.current_lat,
            lng: st.current_lng,
            heading: st.heading,
            speed: st.speed,
            accuracy: st.accuracy,
            updatedAt: st.updated_at,
          };
          myPosRef.current = pos;
          setMyPos(pos);
        }
        if (st.is_online) {
          setOnline(true);
          startGps();
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setStatusLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [startGps]);

  useEffect(() => {
    return () => {
      watchTokenRef.current += 1;
      stopWatchRef.current?.();
      stopWatchRef.current = null;
    };
  }, []);

  // Compartir estado en línea + última ubicación con la clínica cada 8 s
  useEffect(() => {
    if (!online) return;
    let stopped = false;
    const push = async () => {
      const p = myPosRef.current;
      try {
        await setDriverAvailability({
          isOnline: true,
          lat: p?.lat ?? null,
          lng: p?.lng ?? null,
          heading: p?.heading ?? null,
          speed: p?.speed ?? null,
          accuracy: p?.accuracy ?? null,
        });
        if (!stopped) setOnlineWarning(null);
      } catch (err) {
        if (!stopped) {
          setOnlineWarning(
            err instanceof Error ? err.message : 'No se pudo sincronizar tu estado en línea.'
          );
        }
      }
    };
    void push();
    const interval = setInterval(() => void push(), 8000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  }, [online, setDriverAvailability]);

  const activateOnline = useCallback(async () => {
    unlockAlertAudio();
    setOnlineBusy(true);
    setError(null);
    setOnline(true);
    startGps();
    try {
      const p = myPosRef.current;
      await setDriverAvailability({
        isOnline: true,
        lat: p?.lat ?? null,
        lng: p?.lng ?? null,
      });
    } catch (err) {
      setOnline(false);
      stopGps();
      setError(err instanceof Error ? err.message : 'No se pudo conectar tu sesión.');
    } finally {
      setOnlineBusy(false);
    }
  }, [setDriverAvailability, startGps, stopGps]);

  const deactivateOnline = useCallback(async () => {
    setOnlineBusy(true);
    setError(null);
    setOnline(false);
    stopGps();
    try {
      const p = myPosRef.current;
      await setDriverAvailability({
        isOnline: false,
        lat: p?.lat ?? null,
        lng: p?.lng ?? null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar tu estado.');
    } finally {
      setOnlineBusy(false);
    }
  }, [setDriverAvailability, stopGps]);

  const handleToggleOnline = () => {
    if (onlineBusy) return;
    if (online) void deactivateOnline();
    else void activateOnline();
  };

  // Alertas visuales, sonoras y del navegador cuando se asigna un traslado nuevo
  useEffect(() => {
    // Si un traslado deja de estar pendiente (aceptado/rechazado), olvidarlo
    // para que vuelva a alertar si la clínica lo reasigna a este mismo chofer.
    const currentIds = new Set(unacceptedTrips.map((t) => t.id));
    seenAssignmentsRef.current.forEach((id) => {
      if (!currentIds.has(id)) seenAssignmentsRef.current.delete(id);
    });
    if (unacceptedTrips.length === 0) return;
    const unseen = unacceptedTrips.filter((t) => !seenAssignmentsRef.current.has(t.id));
    if (unseen.length === 0) return;
    unseen.forEach((t) => seenAssignmentsRef.current.add(t.id));
    const newest = unseen[0];
    setAlertTripId(newest.id);
    playAssignmentAlert();
    void vibrateAlert('assignment');
    void showLocalNotification(
      'Nuevo traslado asignado',
      `${newest.pet_name ?? 'Mascota'} · ${newest.address ?? newest.branch_name ?? ''}`
    );
  }, [unacceptedTrips]);

  const requestNotificationPermission = async () => {
    unlockAlertAudio();
    try {
      const permission = await requestDeviceNotificationPermission();
      setNotifPermission(permission);
      if (permission === 'granted') {
        await ensureNotificationChannel();
      }
    } catch {
      // Sin permiso: el aviso dentro de la app sigue funcionando.
    }
  };

  // Desbloquea el audio con la primera interacción del usuario (requisito de WebView/navegador).
  useEffect(() => {
    const unlock = () => unlockAlertAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Rastreo GPS del viaje activo (cliente y clínica lo ven en vivo)
  const trackableTrip = useMemo(
    () =>
      online && currentTrip && currentTrip.driver_accepted_at && isTrackableStatus(currentTrip.status)
        ? currentTrip
        : null,
    [online, currentTrip]
  );

  useEffect(() => {
    if (!trackableTrip) return;
    const tripId = trackableTrip.id;
    const push = async () => {
      const p = myPosRef.current;
      if (!p) return;
      try {
        await sendTracking(tripId, p.lat, p.lng, {
          heading: p.heading,
          speed: p.speed,
          accuracy: p.accuracy,
        });
        setTrackingError(null);
      } catch (err) {
        setTrackingError(
          err instanceof Error ? err.message : 'No se pudo enviar tu ubicación al servidor.'
        );
      }
    };
    void push();
    const interval = setInterval(() => void push(), 6000);
    return () => clearInterval(interval);
  }, [trackableTrip, sendTracking]);

  const destination = useMemo<{
    lat: number;
    lng: number;
    kind: 'pickup' | 'dropoff';
  } | null>(() => {
    if (!currentTrip) return null;
    if (currentTrip.status === 'picked_up' || currentTrip.status === 'arrived_at_clinic') {
      if (currentTrip.branch_lat != null && currentTrip.branch_lng != null) {
        return { lat: currentTrip.branch_lat, lng: currentTrip.branch_lng, kind: 'dropoff' };
      }
      return null;
    }
    if (currentTrip.lat != null && currentTrip.lng != null) {
      return { lat: currentTrip.lat, lng: currentTrip.lng, kind: 'pickup' };
    }
    return null;
  }, [currentTrip]);

  // Ruta real + ETA con OSRM (se recalcula cada 15 s o al avanzar ~120 m)
  useEffect(() => {
    if (
      !currentTrip ||
      !destination ||
      ['arrived_at_clinic', 'completed', 'cancelled', 'in_progress'].includes(currentTrip.status)
    ) {
      routeRequestIdRef.current += 1;
      routeMetaRef.current = { key: '', origin: null, at: 0 };
      setRoute(null);
      setRouteLoading(false);
      return;
    }
    const origin: RoutePoint | null =
      myPos != null
        ? { lat: myPos.lat, lng: myPos.lng }
        : currentTrip.driver_lat != null && currentTrip.driver_lng != null
        ? { lat: currentTrip.driver_lat, lng: currentTrip.driver_lng }
        : null;
    if (!origin) {
      setRoute(null);
      return;
    }
    const key = `${currentTrip.id}:${destination.kind}:${destination.lat.toFixed(5)},${destination.lng.toFixed(5)}`;
    const now = Date.now();
    const meta = routeMetaRef.current;
    const moved = meta.origin ? movedKm(meta.origin, origin) : Infinity;
    if (meta.key === key && now - meta.at < 15000 && moved < 0.12) {
      return;
    }
    routeMetaRef.current = { key, origin, at: now };
    const requestId = ++routeRequestIdRef.current;
    setRouteLoading(true);
    void fetchDrivingRoute(origin, destination)
      .then((result) => {
        if (requestId !== routeRequestIdRef.current) return;
        if (result) setRoute(result);
        setRouteLoading(false);
      })
      .catch(() => {
        if (requestId === routeRequestIdRef.current) setRouteLoading(false);
      });
  }, [
    currentTrip?.id,
    currentTrip?.status,
    currentTrip?.driver_lat,
    currentTrip?.driver_lng,
    destination?.kind,
    destination?.lat,
    destination?.lng,
    myPos?.lat,
    myPos?.lng,
  ]);

  const handleAccept = async (trip: FeedAppointment) => {
    if (busyId) return;
    unlockAlertAudio();
    setBusyId(trip.id);
    setError(null);
    setSuccess(null);
    try {
      if (!online) {
        await activateOnline();
      }
      await acceptDriverAssignment(trip.id);
      setSelectedId(trip.id);
      setAlertTripId(null);
      playSoftConfirmation();
      void vibrateAlert('confirm');
      setSuccess('Traslado aceptado. Ya puedes iniciar el recorrido.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo aceptar el traslado.');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (trip: FeedAppointment) => {
    if (busyId) return;
    const reason = window.prompt(
      '¿Por qué no puedes tomar este traslado? (opcional, se avisará a la clínica)'
    );
    if (reason === null) return;
    setBusyId(trip.id);
    setError(null);
    setSuccess(null);
    try {
      await rejectDriverAssignment(trip.id, reason.trim() || null);
      setAlertTripId(null);
      if (selectedId === trip.id) setSelectedId(null);
      setSuccess('Traslado rechazado. La clínica ya fue notificada para reasignarlo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo rechazar el traslado.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvance = async (trip: FeedAppointment) => {
    const next = NEXT_STEP[trip.status];
    if (!next || busyId) return;
    setBusyId(trip.id);
    setError(null);
    setSuccess(null);
    try {
      if (!online) await activateOnline();
      await setStatus(trip.id, next.status, `Chofer: ${next.label}`);
      setSuccess(`Estado actualizado: ${APPOINTMENT_STATUS_LABELS[next.status]}`);
      if (next.status === 'in_transit') unlockAlertAudio();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    } finally {
      setBusyId(null);
    }
  };

  const openProfileModal = () => {
    if (!profile) return;
    setProfileName(profile.full_name ?? '');
    setProfilePhone(profile.phone ?? '');
    setProfileVehicle(profile.vehicle_model ?? '');
    setProfilePlate(profile.license_plate ?? '');
    setProfilePhotoFile(null);
    setProfilePhotoPreview(null);
    setProfileError(null);
    setProfileOpen(true);
  };

  const closeProfileModal = () => {
    if (profilePhotoPreview?.startsWith('blob:')) URL.revokeObjectURL(profilePhotoPreview);
    setProfilePhotoPreview(null);
    setProfilePhotoFile(null);
    setProfileError(null);
    setProfileOpen(false);
  };

  const applyProfilePhotoFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setProfileError('Selecciona una imagen (JPG, PNG o WebP).');
      return;
    }
    if (profilePhotoPreview?.startsWith('blob:')) URL.revokeObjectURL(profilePhotoPreview);
    setProfilePhotoFile(file);
    setProfilePhotoPreview(URL.createObjectURL(file));
    setProfileError(null);
  };

  const handleProfilePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    applyProfilePhotoFile(file);
    e.target.value = '';
  };

  const handlePickPhoto = async () => {
    if (profileSaving) return;
    if (!isNativeApp()) {
      photoInputRef.current?.click();
      return;
    }
    const file = await pickNativePhoto();
    if (file) applyProfilePhotoFile(file);
  };

  const handleExternalLink = (e: React.MouseEvent<HTMLAnchorElement>, url: string) => {
    if (!isNativeApp()) return;
    if (/^https?:/i.test(url)) {
      e.preventDefault();
      void openExternalUrl(url);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile || profileSaving) return;
    const cleanName = profileName.trim();
    if (!cleanName) {
      setProfileError('El nombre no puede quedar vacío.');
      return;
    }
    setProfileSaving(true);
    setProfileError(null);
    try {
      let avatarUrl = profile.avatar_url;
      if (profilePhotoFile) {
        avatarUrl = await uploadImage({
          file: profilePhotoFile,
          userId: profile.id,
          kind: 'chofer',
        });
      }
      await updateDriverProfile({
        full_name: cleanName,
        phone: profilePhone.trim() || null,
        avatar_url: avatarUrl,
        vehicle_model: profileVehicle.trim() || null,
        license_plate: profilePlate.trim().toUpperCase() || null,
      });
      closeProfileModal();
      setSuccess('Datos actualizados. El cliente y la clínica verán tu nueva información.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'No se pudieron guardar tus datos. Intenta de nuevo.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (online) {
        await api.setDriverStatus({
          isOnline: false,
          lat: myPosRef.current?.lat ?? null,
          lng: myPosRef.current?.lng ?? null,
        });
      }
    } catch {
      // Ignorar error de red al cerrar sesión.
    }
    stopGps();
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  const gpsActive = gpsStatus === 'active';
  const myMarker = myPos ?? (currentTrip?.driver_lat != null && currentTrip?.driver_lng != null
    ? { lat: currentTrip.driver_lat, lng: currentTrip.driver_lng }
    : null);

  const mapCenter = useMemo(() => {
    if (myPos) return { lat: myPos.lat, lng: myPos.lng };
    if (displayTrip?.lat != null && displayTrip?.lng != null) {
      return { lat: displayTrip.lat, lng: displayTrip.lng };
    }
    if (displayTrip?.branch_lat != null && displayTrip?.branch_lng != null) {
      return { lat: displayTrip.branch_lat, lng: displayTrip.branch_lng };
    }
    return { lat: 19.3824, lng: -99.1762 };
  }, [myPos, displayTrip]);

  // Seguir al chofer en el mapa y encuadrar la ruta/destino cuando cambia.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.google?.maps) return;
    const pts: RoutePoint[] = [];
    if (myPos) pts.push({ lat: myPos.lat, lng: myPos.lng });
    if (route) pts.push(...route.points);
    if (displayTrip?.lat != null && displayTrip?.lng != null) {
      pts.push({ lat: displayTrip.lat, lng: displayTrip.lng });
    }
    if (displayTrip?.branch_lat != null && displayTrip?.branch_lng != null) {
      pts.push({ lat: displayTrip.branch_lat, lng: displayTrip.branch_lng });
    }
    if (pts.length === 0) return;
    if (pts.length === 1) {
      map.panTo(pts[0]);
      return;
    }
    const bounds = new window.google.maps.LatLngBounds();
    pts.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, { top: 120, right: 48, bottom: 320, left: 48 });
  }, [
    myPos?.lat,
    myPos?.lng,
    route,
    displayTrip?.id,
    displayTrip?.lat,
    displayTrip?.lng,
    displayTrip?.branch_lat,
    displayTrip?.branch_lng,
  ]);

  if (profileLoading || (feedLoading && feed.length === 0) || !statusLoaded) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">
          Cargando panel de chofer...
        </p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
        <AlertCircle className="w-10 h-10 text-amber-400" />
        <p className="font-black">No se pudo cargar tu perfil.</p>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="rounded-full bg-white text-slate-900 px-5 py-2.5 text-xs font-black"
        >
          Ir al inicio de sesión
        </button>
      </div>
    );
  }

  const stepIndex = currentTrip ? DRIVER_STEP_FLOW.indexOf(currentTrip.status) : -1;
  const nextStep = currentTrip ? NEXT_STEP[currentTrip.status] : undefined;
  const pickupPhase =
    currentTrip &&
    ['driver_assigned', 'in_transit', 'arrived_at_home'].includes(currentTrip.status);
  const targetAddress = currentTrip
    ? pickupPhase
      ? currentTrip.address || currentTrip.owner_address || 'Domicilio del cliente'
      : `${currentTrip.branch_name ?? 'Sucursal'}${currentTrip.branch_address ? ` — ${currentTrip.branch_address}` : ''}`
    : '';
  const targetPoint =
    currentTrip && pickupPhase
      ? currentTrip.lat != null && currentTrip.lng != null
        ? { lat: currentTrip.lat, lng: currentTrip.lng }
        : null
      : currentTrip && currentTrip.branch_lat != null && currentTrip.branch_lng != null
      ? { lat: currentTrip.branch_lat, lng: currentTrip.branch_lng }
      : null;
  const whatsappPhone = (currentTrip?.owner_phone ?? '').replace(/\D/g, '');
  const activeQueue = acceptedTrips.filter((t) => t.id !== currentTrip?.id);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-900 text-slate-900 font-sans">
      {/* Mapa a pantalla completa */}
      <div className="absolute inset-0">
        <MapaBase
          centro={mapCenter}
          zoom={15}
          style={{ height: '100%', width: '100%', minHeight: '100%', borderRadius: 0 }}
          className="rounded-none"
          onLoad={(map) => {
            mapRef.current = map;
          }}
          onUnmount={() => {
            mapRef.current = null;
          }}
        >
          <>
            {route && route.points.length >= 2 && route.source === 'osrm' && (
              <>
                <Linea puntos={route.points} color="#2563EB" grosor={14} opacidad={0.2} zIndex={2} />
                <Linea puntos={route.points} color="#2563EB" grosor={7} opacidad={1} zIndex={3} />
              </>
            )}
            {route && route.points.length >= 2 && route.source !== 'osrm' && (
              <Linea puntos={route.points} color="#2563EB" grosor={6} opacidad={0.8} punteada zIndex={3} />
            )}
            {displayTrip?.lat != null && displayTrip?.lng != null && (
              <MarcadorSvg
                posicion={{ lat: displayTrip.lat, lng: displayTrip.lng }}
                svg={svgPinDomicilio()}
                ancho={34}
                alto={44}
                anclaX={17}
                anclaY={44}
                titulo="Domicilio del cliente"
                zIndex={4}
              />
            )}
            {displayTrip?.branch_lat != null && displayTrip?.branch_lng != null && (
              <MarcadorSvg
                posicion={{ lat: displayTrip.branch_lat, lng: displayTrip.branch_lng }}
                svg={svgPinClinica()}
                ancho={34}
                alto={44}
                anclaX={17}
                anclaY={44}
                titulo="Clínica veterinaria"
                zIndex={4}
              />
            )}
            {myMarker && (
              <MarcadorSvg
                posicion={{ lat: myMarker.lat, lng: myMarker.lng }}
                svg={svgVehiculoRumbo(myPos?.heading ?? 0, '#0F172A')}
                ancho={46}
                alto={72}
                anclaX={23}
                anclaY={44}
                titulo="Tú"
                zIndex={6}
              />
            )}
          </>
        </MapaBase>
      </div>

      {/* Barra superior flotante */}
      <header className="absolute top-0 inset-x-0 z-40 p-3 flex items-start justify-between gap-2 pointer-events-none">
        <button
          type="button"
          onClick={openProfileModal}
          className="pointer-events-auto flex items-center gap-2.5 bg-slate-950/90 backdrop-blur-xl rounded-2xl px-3 py-2.5 border border-white/10 shadow-2xl text-white min-w-0 text-left hover:bg-slate-900 transition"
          title="Editar mi foto y datos"
        >
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative ${
              online ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Car className="w-5 h-5" />
            )}
            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-slate-950 border border-white/20 flex items-center justify-center">
              <Pencil className="w-2.5 h-2.5 text-white" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
              {online ? 'En línea · Unidad móvil' : 'Desconectado'}
            </p>
            <p className="text-xs font-black truncate">{profile.full_name}</p>
          </div>
          <span
            className={`ml-1 w-2 h-2 rounded-full shrink-0 ${
              online ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
            }`}
          />
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 bg-slate-950/90 backdrop-blur-xl rounded-2xl p-1.5 border border-white/10 shadow-2xl">
          <button
            type="button"
            onClick={handleToggleOnline}
            disabled={onlineBusy}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[10px] font-black uppercase tracking-wide transition ${
              online
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
            }`}
            title={online ? 'Desconectarse' : 'Conectarse para recibir traslados'}
          >
            {onlineBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Power className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{online ? 'En línea' : 'Conectarse'}</span>
          </button>

          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={() => void requestNotificationPermission()}
              className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-300 hover:bg-slate-700"
              title="Activar alertas del navegador"
            >
              <Bell className="w-4 h-4" />
            </button>
          )}

          <NotificationCenter variant="driver" panelSide="right" />

          <button
            type="button"
            onClick={() => void refreshFeed()}
            className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-700"
            title="Actualizar"
          >
            <RefreshCw className={`w-4 h-4 ${feedLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 hover:bg-slate-700"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Avisos flotantes */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-md flex flex-col gap-2 pointer-events-none">
        {(error || feedError) && (
          <div className="pointer-events-auto bg-rose-950/95 border border-rose-700 text-rose-100 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2 shadow-2xl">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error || feedError}
          </div>
        )}
        {success && (
          <div className="pointer-events-auto bg-emerald-950/95 border border-emerald-700 text-emerald-100 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2 shadow-2xl">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
          </div>
        )}
        {(onlineWarning || trackingError) && (
          <div className="pointer-events-auto bg-amber-950/95 border border-amber-700 text-amber-100 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2 shadow-2xl">
            <WifiOff className="w-4 h-4 shrink-0 mt-0.5" /> {onlineWarning || trackingError}
          </div>
        )}
        {!online && gpsStatus === 'denied' && (
          <div className="pointer-events-auto bg-slate-950/95 border border-amber-600 text-amber-100 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2 shadow-2xl">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            Activa el permiso de ubicación en tu navegador para poder recibir y rastrear traslados.
          </div>
        )}
      </div>

      {/* Panel inferior estilo Uber */}
      <div className="absolute bottom-0 inset-x-0 z-30 p-3 md:p-5 pointer-events-none">
        <div className="w-full max-w-lg mx-auto pointer-events-auto flex flex-col gap-2.5">
          {unacceptedTrips.length > 0 && !alertTrip && (
            <div className="bg-amber-400 text-slate-950 rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="w-4 h-4 shrink-0" />
                <p className="text-[11px] font-black truncate">
                  Tienes {unacceptedTrips.length} traslado(s) por aceptar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertTripId(unacceptedTrips[0].id)}
                className="shrink-0 rounded-full bg-slate-950 text-white px-3 py-1.5 text-[10px] font-black uppercase"
              >
                Revisar
              </button>
            </div>
          )}

          {!online && (
            <div className="bg-white rounded-[28px] p-5 shadow-2xl border border-slate-200">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
                  <Power className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Panel de chofer
                  </p>
                  <h2 className="text-xl font-black leading-tight">Estás desconectado</h2>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1">
                    Conéctate para recibir traslados, recibir alertas al instante y compartir tu
                    ubicación en vivo con el cliente y la clínica.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void activateOnline()}
                disabled={onlineBusy}
                className="mt-4 w-full rounded-2xl bg-slate-950 text-white py-4 text-sm font-black flex items-center justify-center gap-2 hover:bg-slate-800 transition disabled:opacity-60"
              >
                {onlineBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wifi className="w-4 h-4" />
                )}
                Conectarse para recibir traslados
              </button>
              <button
                type="button"
                onClick={openProfileModal}
                className="mt-2 w-full rounded-2xl border-2 border-slate-200 bg-white text-slate-700 py-3 text-xs font-black flex items-center justify-center gap-1.5 hover:bg-slate-50 transition"
              >
                <Camera className="w-4 h-4" /> Editar mi foto y datos
              </button>
              {gpsStatus === 'denied' && (
                <p className="mt-3 text-[10px] font-bold text-rose-600 bg-rose-50 border border-rose-100 rounded-2xl p-2.5">
                  Permiso de ubicación denegado. Actívalo en tu navegador para poder conectarte con
                  rastreo.
                </p>
              )}
            </div>
          )}

          {online && !currentTrip && (
            <div className="bg-white rounded-[28px] p-5 shadow-2xl border border-slate-200">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    En línea · Esperando traslados
                  </p>
                  <h2 className="text-xl font-black leading-tight mt-0.5">Listo para conducir</h2>
                </div>
                <span
                  className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                    gpsActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {gpsActive ? 'GPS activo' : 'Buscando GPS'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <p className="text-2xl font-black leading-none">{completedToday}</p>
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mt-1">
                    Completados hoy
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <p className="text-2xl font-black leading-none">{activeTrips.length}</p>
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mt-1">
                    Activos
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3">
                  <p className="text-2xl font-black leading-none">{recentCompleted.length}</p>
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mt-1">
                    Recientes
                  </p>
                </div>
              </div>

              <div className="mt-3 rounded-2xl bg-slate-950 text-white px-3.5 py-3 flex items-center gap-2.5">
                <Car className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black truncate">
                    {profile.vehicle_model || 'Sin vehículo registrado'}
                  </p>
                  <p className="text-[9px] font-bold text-slate-400">
                    {profile.license_plate || 'Sin placas'} · Conductor interno
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openProfileModal}
                  className="shrink-0 rounded-xl bg-white/10 border border-white/10 px-2.5 py-1.5 text-[9px] font-black uppercase text-slate-200 hover:bg-white/20 flex items-center gap-1"
                >
                  <Pencil className="w-3 h-3" /> Editar
                </button>
              </div>

              {recentCompleted.length > 0 && (
                <div className="mt-3">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                    Últimos traslados
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {recentCompleted.slice(0, 3).map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center gap-2.5 rounded-2xl bg-slate-50 border border-slate-100 px-3 py-2"
                      >
                        <PetImage
                          src={a.pet_photo}
                          alt={a.pet_name ?? 'Mascota'}
                          className="w-8 h-8 rounded-xl"
                          iconClassName="w-4 h-4 text-slate-400"
                          fallbackClassName="bg-slate-200"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-black truncate">
                            {a.pet_name ?? 'Mascota'} · {a.service_summary}
                          </p>
                          <p className="text-[9px] font-bold text-slate-400 truncate">
                            {api.formatDateShort(a.scheduled_date)} · {a.branch_name ?? 'Sucursal'}
                          </p>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-3 text-[9px] font-bold text-slate-400 text-center">
                Conductor interno: los traslados no generan cobro por viaje.
              </p>
            </div>
          )}

          {currentTrip && (
            <>
              {activeQueue.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-0.5">
                  {activeTrips.map((trip) => (
                    <button
                      key={trip.id}
                      type="button"
                      onClick={() => setSelectedId(trip.id)}
                      className={`shrink-0 rounded-full px-3 py-2 text-[10px] font-black border transition ${
                        trip.id === currentTrip.id
                          ? 'bg-slate-950 text-white border-slate-950'
                          : 'bg-white/95 text-slate-700 border-slate-200'
                      }`}
                    >
                      {trip.pet_name ?? 'Mascota'} · {APPOINTMENT_STATUS_LABELS[trip.status]}
                    </button>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-[28px] shadow-2xl border border-slate-200 overflow-hidden max-h-[74vh] flex flex-col">
                <div className="px-4 pt-4 pb-3 border-b border-slate-100">
                  <div className="flex gap-1 mb-3">
                    {DRIVER_STEP_FLOW.map((step, idx) => (
                      <div
                        key={step}
                        className={`h-1.5 flex-1 rounded-full transition ${
                          idx <= stepIndex ? 'bg-slate-950' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[currentTrip.status]}`}
                      >
                        {currentTrip.status === 'driver_assigned' && currentTrip.driver_accepted_at
                          ? 'Aceptado · listo para iniciar'
                          : APPOINTMENT_STATUS_LABELS[currentTrip.status]}
                      </span>
                      <p className="text-[11px] font-bold text-slate-500 mt-1.5 flex items-center gap-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        {api.formatDateLong(currentTrip.scheduled_date)} ·{' '}
                        {api.formatTime(currentTrip.scheduled_start_time)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-black leading-none">
                        {route
                          ? formatRouteEta(route)
                          : routeLoading
                          ? '…'
                          : currentTrip.status === 'arrived_at_clinic'
                          ? 'Listo'
                          : '—'}
                      </p>
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mt-1">
                        {route
                          ? `${formatRouteDistance(route.distanceKm)} · ETA`
                          : 'Tiempo estimado'}
                      </p>
                      <p
                        className={`text-[9px] font-black mt-1 flex items-center justify-end gap-1 ${
                          gpsActive ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            gpsActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                          }`}
                        />
                        {gpsActive ? 'GPS en vivo' : 'Sin GPS'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 overflow-y-auto flex flex-col gap-3">
                  {/* Destino actual */}
                  <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        pickupPhase
                          ? 'bg-slate-950 text-white'
                          : 'bg-pawsBlue-500 text-white'
                      }`}
                    >
                      {pickupPhase ? (
                        <Home className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                        {pickupPhase ? 'Recoger en domicilio' : 'Entregar en clínica'}
                      </p>
                      <p className="text-xs font-black text-slate-900 mt-0.5 leading-snug">
                        {targetAddress}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500 mt-1 flex items-center gap-1">
                        <User className="w-3 h-3 shrink-0" />
                        {currentTrip.owner_name ?? 'Cliente'}
                        {currentTrip.owner_phone ? ` · ${currentTrip.owner_phone}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Mascota y servicio */}
                  <div className="flex items-start gap-3">
                    <PetImage
                      src={currentTrip.pet_photo}
                      alt={currentTrip.pet_name ?? 'Mascota'}
                      className="w-12 h-12 rounded-2xl"
                      iconClassName="w-5 h-5 text-slate-400"
                      fallbackClassName="bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black leading-tight truncate">
                        {currentTrip.pet_name ?? 'Mascota'}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500">
                        {api.speciesLabel(currentTrip.species)}
                        {currentTrip.breed ? ` · ${currentTrip.breed}` : ''}
                        {currentTrip.service_summary ? ` · ${currentTrip.service_summary}` : ''}
                      </p>
                      {currentTrip.pet_allergies && currentTrip.pet_allergies.length > 0 && (
                        <p className="text-[9px] font-black text-rose-600 mt-1">
                          Alergias: {currentTrip.pet_allergies.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {currentTrip.notes && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-[10px] font-bold text-amber-800">
                      Notas: {currentTrip.notes}
                    </div>
                  )}
                </div>

                <div className="p-4 pt-3 border-t border-slate-100 bg-slate-50 flex flex-col gap-2.5">
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setNavOpen(true)}
                      disabled={!targetPoint}
                      className="col-span-2 rounded-2xl bg-slate-950 text-white py-2.5 flex flex-col items-center justify-center gap-1 text-[9px] font-black hover:bg-slate-800 disabled:opacity-40"
                    >
                      <Compass className="w-4 h-4" /> Navegar
                    </button>
                    <button
                      type="button"
                      onClick={() => setChatOpen(true)}
                      className="relative rounded-2xl bg-white border border-slate-200 py-2.5 flex flex-col items-center justify-center gap-1 text-[9px] font-black text-slate-700 hover:bg-slate-100"
                    >
                      <MessageCircle className="w-4 h-4" /> Mensaje
                      {chatUnread > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center px-1 shadow">
                          {chatUnread > 9 ? '9+' : chatUnread}
                        </span>
                      )}
                    </button>
                    {currentTrip.owner_phone ? (
                      <a
                        href={`tel:${currentTrip.owner_phone}`}
                        className="rounded-2xl bg-white border border-slate-200 py-2.5 flex flex-col items-center justify-center gap-1 text-[9px] font-black text-slate-700 hover:bg-slate-100"
                      >
                        <Phone className="w-4 h-4" /> Llamar
                      </a>
                    ) : (
                      <span className="rounded-2xl bg-slate-100 border border-slate-200 py-2.5 flex flex-col items-center justify-center gap-1 text-[9px] font-black text-slate-300">
                        <Phone className="w-4 h-4" /> Llamar
                      </span>
                    )}
                  </div>
                  {whatsappPhone && (
                    <a
                      href={`https://wa.me/${whatsappPhone}`}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => handleExternalLink(e, `https://wa.me/${whatsappPhone}`)}
                      className="w-full rounded-2xl bg-emerald-50 border border-emerald-200 py-2.5 flex items-center justify-center gap-2 text-[10px] font-black text-emerald-700 hover:bg-emerald-100"
                    >
                      <MessageCircle className="w-4 h-4" /> Escribir por WhatsApp
                    </a>
                  )}

                  {nextStep ? (
                    <button
                      type="button"
                      onClick={() => void handleAdvance(currentTrip)}
                      disabled={busyId === currentTrip.id}
                      className={`w-full rounded-2xl py-4 text-sm font-black text-white flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60 ${
                        nextStep.status === 'picked_up'
                          ? 'bg-emerald-600 hover:bg-emerald-500'
                          : 'bg-slate-950 hover:bg-slate-800'
                      }`}
                    >
                      {busyId === currentTrip.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : currentTrip.status === 'in_transit' ? (
                        <MapPin className="w-4 h-4" />
                      ) : (
                        <PlayCircle className="w-4 h-4" />
                      )}
                      {nextStep.label}
                    </button>
                  ) : currentTrip.status === 'arrived_at_clinic' ? (
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-center">
                      <ShieldCheck className="w-5 h-5 mx-auto text-emerald-600" />
                      <p className="text-[11px] font-black text-emerald-800 mt-1">
                        Mascota entregada en clínica
                      </p>
                      <p className="text-[9px] font-bold text-emerald-700 mt-0.5">
                        El equipo veterinario ya fue notificado. Tu rastreo se detuvo en la sucursal.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-[10px] font-bold text-amber-800 text-center">
                      Esperando el siguiente paso de la clínica.
                    </div>
                  )}

                  {currentTrip.status === 'driver_assigned' && (
                    <button
                      type="button"
                      onClick={() => void handleReject(currentTrip)}
                      disabled={busyId === currentTrip.id}
                      className="text-[10px] font-black text-rose-600 py-1.5 flex items-center justify-center gap-1.5"
                    >
                      <XCircle className="w-3.5 h-3.5" /> No puedo realizar este traslado
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal de nueva asignación (alerta tipo Uber) */}
      {alertTrip && (
        <div className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-[32px] shadow-2xl overflow-hidden border-2 border-emerald-400/70">
            <div className="bg-slate-950 text-white p-5 relative overflow-hidden">
              <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-emerald-500/20 blur-2xl" />
              <div className="relative flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 animate-pulse">
                  <BellRing className="w-6 h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    Nuevo traslado asignado
                  </p>
                  <h3 className="text-xl font-black leading-tight mt-0.5">
                    {alertTrip.pet_name ?? 'Mascota'}
                  </h3>
                  <p className="text-[11px] font-bold text-slate-300 mt-1">
                    {api.formatDateLong(alertTrip.scheduled_date)} ·{' '}
                    {api.formatTime(alertTrip.scheduled_start_time)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertTripId(null)}
                  className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-slate-300 hover:bg-white/20 shrink-0"
                  title="Ver el mapa"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 flex flex-col gap-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-950 text-white flex items-center justify-center shrink-0">
                  <Home className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                    Recoger en
                  </p>
                  <p className="text-xs font-black leading-snug mt-0.5">
                    {alertTrip.address || alertTrip.owner_address || 'Domicilio del cliente'}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 mt-1">
                    {alertTrip.owner_name ?? 'Cliente'} · {alertTrip.pet_name ?? 'Mascota'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-pawsBlue-500 text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                    Entregar en clínica
                  </p>
                  <p className="text-xs font-black leading-snug mt-0.5">
                    {alertTrip.branch_name ?? 'Sucursal'}
                    {alertTrip.branch_address ? ` — ${alertTrip.branch_address}` : ''}
                  </p>
                  <p className="text-[10px] font-bold text-slate-500 mt-1 truncate">
                    {alertTrip.service_summary}
                  </p>
                </div>
              </div>

              {alertTrip.notes && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-[10px] font-bold text-amber-800">
                  Notas: {alertTrip.notes}
                </div>
              )}

              <p className="text-[10px] font-bold text-slate-500 flex items-start gap-1.5">
                <Wifi className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                Al aceptar compartirás tu ubicación en tiempo real con el cliente y la clínica.
              </p>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleReject(alertTrip)}
                  disabled={busyId === alertTrip.id}
                  className="flex-1 rounded-2xl border-2 border-rose-200 bg-white text-rose-600 py-3.5 text-xs font-black hover:bg-rose-50 disabled:opacity-60"
                >
                  Rechazar
                </button>
                <button
                  type="button"
                  onClick={() => void handleAccept(alertTrip)}
                  disabled={busyId === alertTrip.id}
                  className="flex-[1.6] rounded-2xl bg-slate-950 text-white py-3.5 text-xs font-black flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-60"
                >
                  {busyId === alertTrip.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  Aceptar traslado
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navegación paso a paso a pantalla completa (estilo Uber) */}
      {navOpen && currentTrip && destination && (
        <MapaNavegacion
          posicionGps={myPos ? { lat: myPos.lat, lng: myPos.lng } : null}
          rumboGps={myPos?.heading ?? null}
          destino={destination}
          tipoDestino={pickupPhase ? 'pickup' : 'dropoff'}
          titulo={currentTrip.pet_name ?? 'Traslado'}
          direccion={targetAddress}
          onClose={() => setNavOpen(false)}
          onLlegada={
            nextStep
              ? () => {
                  setNavOpen(false);
                  void handleAdvance(currentTrip);
                }
              : undefined
          }
          llegadaLabel={nextStep?.label ?? 'He llegado'}
          onChat={() => setChatOpen(true)}
          mensajesNoLeidos={chatUnread}
          telefono={currentTrip.owner_phone}
          whatsapp={currentTrip.owner_phone}
          muted={navMuted}
          onToggleMuted={() => setNavMuted((m) => !m)}
        />
      )}

      {/* Chat en vivo con el cliente (sin salir de la app) */}
      <ChatTraslado
        open={chatOpen && !!currentTrip}
        onClose={() => setChatOpen(false)}
        appointmentId={currentTrip?.id ?? null}
        currentUserId={profile?.id ?? null}
        titulo={currentTrip?.pet_name ? `Mensajes · ${currentTrip.pet_name}` : 'Mensajes del traslado'}
        subtitulo={currentTrip?.owner_name ? `Cliente: ${currentTrip.owner_name}` : 'Chat directo con el cliente'}
      />

      {/* Modal: foto y datos del chofer */}
      {profileOpen && (
        <div className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-t-[32px] sm:rounded-[32px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-slate-950 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-wider text-emerald-300">
                    Panel de chofer
                  </p>
                  <h3 className="text-base font-black leading-tight">Mi foto y datos</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={closeProfileModal}
                disabled={profileSaving}
                className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-slate-300 hover:bg-white/20 shrink-0 disabled:opacity-50"
                title="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-4">
              {/* Foto */}
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-3xl overflow-hidden bg-slate-100 border-2 border-slate-200 flex items-center justify-center shrink-0 relative">
                  {profilePhotoPreview || profile.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profilePhotoPreview || profile.avatar_url || ''}
                      alt={profile.full_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Car className="w-8 h-8 text-slate-400" />
                  )}
                  {profileSaving && profilePhotoFile && (
                    <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black">Foto del chofer</p>
                  <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                    Se mostrará al cliente y a la clínica durante el traslado. Se recorta en
                    cuadrado automáticamente.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handlePickPhoto()}
                    disabled={profileSaving}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-slate-950 text-white px-3 py-2 text-[10px] font-black uppercase cursor-pointer hover:bg-slate-800 transition disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {profilePhotoPreview || profile.avatar_url ? 'Cambiar foto' : 'Subir foto'}
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleProfilePhotoChange}
                    disabled={profileSaving}
                  />
                </div>
              </div>

              {profileError && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 p-3 text-[11px] font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    disabled={profileSaving}
                    className="w-full rounded-2xl border-2 border-slate-100 bg-white px-3.5 py-3 text-xs font-black text-slate-800 outline-none focus:border-slate-900 disabled:opacity-60"
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                    Teléfono de contacto
                  </label>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    disabled={profileSaving}
                    className="w-full rounded-2xl border-2 border-slate-100 bg-white px-3.5 py-3 text-xs font-black text-slate-800 outline-none focus:border-slate-900 disabled:opacity-60"
                    placeholder="Ej. 5512345678"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Modelo del vehículo
                    </label>
                    <input
                      type="text"
                      value={profileVehicle}
                      onChange={(e) => setProfileVehicle(e.target.value)}
                      disabled={profileSaving}
                      className="w-full rounded-2xl border-2 border-slate-100 bg-white px-3.5 py-3 text-xs font-black text-slate-800 outline-none focus:border-slate-900 disabled:opacity-60"
                      placeholder="Ej. Nissan Versa"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Placas
                    </label>
                    <input
                      type="text"
                      value={profilePlate}
                      onChange={(e) => setProfilePlate(e.target.value.toUpperCase())}
                      disabled={profileSaving}
                      className="w-full rounded-2xl border-2 border-slate-100 bg-white px-3.5 py-3 text-xs font-black text-slate-800 outline-none focus:border-slate-900 disabled:opacity-60"
                      placeholder="Ej. ABC123A"
                    />
                  </div>
                </div>
              </div>

              <p className="text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-2xl p-3">
                El cliente verá tu nombre, foto, vehículo y placas cuando tengas un traslado
                asignado.
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={closeProfileModal}
                  disabled={profileSaving}
                  className="flex-1 rounded-2xl border-2 border-slate-200 bg-white text-slate-700 py-3.5 text-xs font-black hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveProfile()}
                  disabled={profileSaving}
                  className="flex-[1.6] rounded-2xl bg-slate-950 text-white py-3.5 text-xs font-black flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-60"
                >
                  {profileSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {profileSaving ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DriverAppPage() {
  return (
    <GoogleMapsProvider>
      <DriverContent />
    </GoogleMapsProvider>
  );
}

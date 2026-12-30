'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { createClient } from '@/lib/supabase/client';
import MapaSeguimiento from '@/components/tracking/MapaSeguimiento';
import ChatTraslado from '@/components/chat/ChatTraslado';
import { TrackingExtras } from '@/components/client/TrackingExtras';
import { useToast } from '@/components/ui/client/Toast';
import { shareOrCopyLink } from '@/lib/native/clientNotify';
import { startDevicePositionWatch } from '@/lib/native/device';
import { distanciaMetros, rumboEntre } from '@/lib/operations/tracking';
import { PetImage } from '@/components/ui/PetImage';
import { Button3D } from '@/components/ui/Button3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { drivingDistanceKm } from '@/lib/operations/homeVisit';
import {
  fetchDrivingRoute,
  formatRouteDistance,
  formatRouteEta,
  gpsAgeLabel,
  isGpsStale,
  movedKm,
  type DrivingRoute,
  type RoutePoint,
} from '@/lib/operations/route';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Clock,
  Dog,
  Loader2,
  MapPin,
  Phone,
  Stethoscope,
  XCircle,
  AlertCircle,
  Navigation,
  Building2,
  RefreshCw,
  CalendarClock,
  Wifi,
  WifiOff,
  X,
  LocateFixed,
  MessageCircle,
  Compass,
  Share2,
} from 'lucide-react';

const MapaNavegacion = dynamic(() => import('@/components/driver/MapaNavegacion'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[95] bg-ink-900 flex items-center justify-center text-white">
      <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
    </div>
  ),
});

const STATUS_FLOW: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'driver_assigned',
  'in_transit',
  'arrived_at_home',
  'picked_up',
  'arrived_at_clinic',
  'in_progress',
  'completed',
];

function TrackingContent() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params.appointmentId;
  const { feed, feedLoading, profile, setStatus, changeModality, refreshFeed, reschedule } = useOperations();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState<string[]>([]);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [liveRoute, setLiveRoute] = useState<DrivingRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [rumbo, setRumbo] = useState(0);
  const [seguirKey, setSeguirKey] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatUnread, setChatUnread] = useState(0);
  const chatOpenRef = useRef(false);
  const [navOpen, setNavOpen] = useState(false);
  const [navMuted, setNavMuted] = useState(false);
  const [clientPos, setClientPos] = useState<RoutePoint | null>(null);
  const [navGpsError, setNavGpsError] = useState<string | null>(null);
  const prevDriverRef = useRef<RoutePoint | null>(null);
  const routeMetaRef = useRef<{ key: string; origin: RoutePoint | null; at: number }>({
    key: '',
    origin: null,
    at: 0,
  });
  const routeRequestRef = useRef(0);

  const appointment = useMemo(
    () => feed.find((a) => a.id === appointmentId) ?? null,
    [feed, appointmentId]
  );

  useEffect(() => {
    void refreshFeed();
  }, [refreshFeed]);

  // Respaldo de sincronización: mientras el chofer esté en ruta refresca cada 6 s.
  const appointmentStatus = appointment?.status;
  useEffect(() => {
    if (
      !appointmentId ||
      !appointmentStatus ||
      !['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up', 'arrived_at_clinic'].includes(
        appointmentStatus
      )
    ) {
      return;
    }
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void refreshFeed();
    }, 6000);
    return () => clearInterval(interval);
  }, [appointmentId, appointmentStatus, refreshFeed]);

  const routeDestination = useMemo<{
    lat: number;
    lng: number;
    kind: 'pickup' | 'dropoff';
  } | null>(() => {
    if (!appointment) return null;
    if (!['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(appointment.status)) {
      return null;
    }
    if (appointment.status === 'picked_up') {
      if (appointment.branch_lat != null && appointment.branch_lng != null) {
        return { lat: appointment.branch_lat, lng: appointment.branch_lng, kind: 'dropoff' };
      }
      return null;
    }
    if (appointment.lat != null && appointment.lng != null) {
      return { lat: appointment.lat, lng: appointment.lng, kind: 'pickup' };
    }
    return null;
  }, [appointment]);

  // Ruta real del chofer hacia el domicilio o la clínica (OSRM) + ETA en vivo.
  useEffect(() => {
    if (
      !appointment ||
      !routeDestination ||
      appointment.driver_lat == null ||
      appointment.driver_lng == null
    ) {
      routeRequestRef.current += 1;
      routeMetaRef.current = { key: '', origin: null, at: 0 };
      setLiveRoute(null);
      setRouteLoading(false);
      return;
    }
    const origin: RoutePoint = { lat: appointment.driver_lat, lng: appointment.driver_lng };
    const key = `${appointment.id}:${routeDestination.kind}:${routeDestination.lat.toFixed(
      5
    )},${routeDestination.lng.toFixed(5)}`;
    const now = Date.now();
    const meta = routeMetaRef.current;
    const moved = meta.origin ? movedKm(meta.origin, origin) : Infinity;
    if (meta.key === key && now - meta.at < 12000 && moved < 0.12) return;
    routeMetaRef.current = { key, origin, at: now };
    const requestId = ++routeRequestRef.current;
    setRouteLoading(true);
    void fetchDrivingRoute(origin, routeDestination)
      .then((result) => {
        if (requestId !== routeRequestRef.current) return;
        if (result) setLiveRoute(result);
        setRouteLoading(false);
      })
      .catch(() => {
        if (requestId === routeRequestRef.current) setRouteLoading(false);
      });
  }, [
    appointment?.id,
    appointment?.status,
    appointment?.driver_lat,
    appointment?.driver_lng,
    routeDestination?.kind,
    routeDestination?.lat,
    routeDestination?.lng,
  ]);

  const headingToClinic =
    appointment?.status === 'picked_up' || appointment?.status === 'arrived_at_clinic';
  const hasLiveDriver = appointment?.driver_lat != null && appointment?.driver_lng != null;
  const gpsStale = hasLiveDriver && isGpsStale(appointment?.tracking_updated_at);

  // Rumbo del vehículo entre lecturas GPS consecutivas (para girar el auto).
  useEffect(() => {
    if (appointment?.driver_lat == null || appointment?.driver_lng == null) return;
    const p = { lat: appointment.driver_lat, lng: appointment.driver_lng };
    const prev = prevDriverRef.current;
    prevDriverRef.current = p;
    if (!prev || distanciaMetros(prev, p) < 3) return;
    setRumbo(Math.round(rumboEntre(prev, p) / 15) * 15 % 360);
  }, [appointment?.driver_lat, appointment?.driver_lng]);

  useEffect(() => {
    prevDriverRef.current = null;
    setRumbo(0);
    setSeguirKey(0);
  }, [appointmentId]);

  const tieneChofer =
    appointment?.assigned_driver_id != null &&
    ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up', 'arrived_at_clinic'].includes(
      appointment.status
    );

  useEffect(() => {
    chatOpenRef.current = chatOpen;
    if (chatOpen) setChatUnread(0);
  }, [chatOpen]);

  useEffect(() => {
    setChatUnread(0);
  }, [appointmentId]);

  // Aviso de nuevos mensajes del chofer en el traslado.
  useEffect(() => {
    if (!tieneChofer || !appointment?.id || !profile?.id) return undefined;
    const supabase = createClient();
    const canal = supabase
      .channel(`client-chat-${appointment.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'appointment_messages',
          filter: `appointment_id=eq.${appointment.id}`,
        },
        (payload) => {
          const msg = payload.new as api.AppointmentMessage;
          if (!msg?.id || msg.sender_id === profile.id) return;
          if (!chatOpenRef.current) setChatUnread((n) => n + 1);
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [tieneChofer, appointment?.id, profile?.id]);

  const sucursalPoint = useMemo<RoutePoint | null>(() => {
    if (!appointment) return null;
    if (appointment.branch_lat == null || appointment.branch_lng == null) return null;
    return { lat: appointment.branch_lat, lng: appointment.branch_lng };
  }, [appointment]);

  const puedeNavegarSucursal =
    appointment != null &&
    appointment.location_type !== 'home_visit' &&
    sucursalPoint != null &&
    !['completed', 'cancelled'].includes(appointment.status);

  useEffect(() => {
    setNavOpen(false);
    setClientPos(null);
    setNavGpsError(null);
  }, [appointmentId]);

  // GPS del cliente solo mientras tiene abierta la navegación a la sucursal.
  useEffect(() => {
    if (!navOpen) {
      setNavGpsError(null);
      return undefined;
    }
    let cancelado = false;
    let detener: (() => void) | null = null;
    setNavGpsError(null);
    void startDevicePositionWatch({
      background: false,
      onPosition: (pos) => {
        if (cancelado) return;
        setClientPos({ lat: pos.lat, lng: pos.lng });
        setNavGpsError(null);
      },
      onError: (_kind, message) => {
        if (!cancelado) setNavGpsError(message);
      },
    }).then((stop) => {
      if (cancelado) stop();
      else detener = stop;
    });
    return () => {
      cancelado = true;
      if (detener) detener();
    };
  }, [navOpen]);

  const center = useMemo(() => {
    if (!appointment) return { lat: 19.3824, lng: -99.1762 };
    if (appointment.driver_lat && appointment.driver_lng) {
      if (routeDestination) {
        return {
          lat: (appointment.driver_lat + routeDestination.lat) / 2,
          lng: (appointment.driver_lng + routeDestination.lng) / 2,
        };
      }
      return { lat: appointment.driver_lat, lng: appointment.driver_lng };
    }
    if (appointment.location_type === 'home_visit' && appointment.lat && appointment.lng) {
      return { lat: appointment.lat, lng: appointment.lng };
    }
    if (appointment.branch_lat && appointment.branch_lng) {
      return { lat: appointment.branch_lat, lng: appointment.branch_lng };
    }
    return { lat: 19.3824, lng: -99.1762 };
  }, [appointment, routeDestination]);

  useEffect(() => {
    if (!showReschedule || !appointment || !appointment.branch_id || !rescheduleDate) {
      setRescheduleSlots([]);
      return;
    }
    const [sh, sm] = appointment.scheduled_start_time.split(':').map(Number);
    const [eh, em] = appointment.scheduled_end_time.split(':').map(Number);
    const duration = Math.max(15, eh * 60 + em - (sh * 60 + sm));
    let active = true;
    setRescheduleLoading(true);
    setRescheduleError(null);
    api
      .fetchAvailableSlots({
        branchId: appointment.branch_id,
        date: rescheduleDate,
        durationMinutes: duration,
        staffId: appointment.assigned_staff_id,
        locationType: appointment.location_type,
        excludeAppointmentId: appointment.id,
      })
      .then((list) => {
        if (!active) return;
        setRescheduleSlots(list);
        setRescheduleTime((prev) => (prev && list.includes(prev) ? prev : list[0] ?? ''));
      })
      .catch((err) => {
        if (!active) return;
        setRescheduleSlots([]);
        setRescheduleTime('');
        setRescheduleError(err instanceof Error ? err.message : 'No se pudieron consultar los horarios.');
      })
      .finally(() => {
        if (active) setRescheduleLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showReschedule, appointment, rescheduleDate]);

  const openReschedule = () => {
    if (!appointment) return;
    setRescheduleDate(appointment.scheduled_date);
    setRescheduleTime('');
    setRescheduleError(null);
    setShowReschedule(true);
  };

  const handleReschedule = async () => {
    if (!appointment || !rescheduleDate || !rescheduleTime) return;
    setRescheduleSaving(true);
    setRescheduleError(null);
    try {
      await reschedule(appointment.id, rescheduleDate, rescheduleTime);
      setShowReschedule(false);
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'No se pudo reprogramar la cita.');
    } finally {
      setRescheduleSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!appointment) return;
    const reason = window.prompt('Motivo de cancelación (opcional):');
    if (reason === null) return;
    setBusy(true);
    setError(null);
    try {
      await setStatus(appointment.id, 'cancelled', reason.trim() || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cancelar la cita.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchModality = async (target: 'clinic' | 'home_visit') => {
    if (!appointment) return;
    setBusy(true);
    setError(null);
    try {
      let distanceKm: number | null = null;
      if (
        target === 'home_visit' &&
        appointment.branch_lat != null &&
        appointment.branch_lng != null &&
        profile?.lat != null &&
        profile?.lng != null
      ) {
        const result = await drivingDistanceKm(
          { lat: appointment.branch_lat, lng: appointment.branch_lng },
          { lat: profile.lat, lng: profile.lng }
        );
        distanceKm = result.km;
      }
      await changeModality(appointment.id, target, distanceKm);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la modalidad.');
    } finally {
      setBusy(false);
    }
  };

  if (feedLoading && !appointment) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-ink-500 p-8">
        <Loader2 className="w-8 h-8 animate-spin text-brand-500" />
        <p className="text-xs font-bold uppercase tracking-wider">Cargando seguimiento...</p>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <AlertCircle className="w-10 h-10 text-ink-300" />
        <p className="font-bold text-ink-800">No encontramos esta cita</p>
        <p className="text-xs font-semibold text-ink-500">Puede que pertenezca a otra cuenta o haya sido eliminada.</p>
        <Link href="/client/pets">
          <Button3D variant="naranja" size="sm">Volver al inicio</Button3D>
        </Link>
      </div>
    );
  }

  const handleQuickShare = async () => {
    if (!appointment.share_token) {
      toast.error('El enlace aún no está disponible');
      return;
    }
    const url = `${window.location.origin}/share/${appointment.share_token}`;
    const result = await shareOrCopyLink({
      title: `Seguimiento de ${appointment.pet_name ?? 'mi mascota'}`,
      text: `Sigue en vivo el traslado de ${appointment.pet_name ?? 'mi mascota'} en Vet3D`,
      url,
    });
    if (result === 'copied') toast.success('Enlace copiado');
    else if (result === 'shared') toast.success('Seguimiento compartido');
  };

  const canCancel = ['pending', 'confirmed', 'driver_assigned'].includes(appointment.status);
  const canSwitchModality = ['pending', 'confirmed', 'driver_assigned'].includes(appointment.status);
  const currentIndex = STATUS_FLOW.indexOf(appointment.status);
  const isCancelled = appointment.status === 'cancelled';

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header estilo Rappi */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-line px-4 py-3 flex items-center justify-between pt-safe">
        <Link
          href="/client/tracking"
          className="w-10 h-10 rounded-full bg-ink-50 border border-line flex items-center justify-center text-ink-800"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="text-center min-w-0">
          <p className="text-[9px] font-bold uppercase tracking-widest text-brand-500">Seguimiento en vivo</p>
          <p className="text-xs font-bold text-ink-900 truncate">
            {appointment.pet_name ?? 'Mascota'} · {api.formatTime(appointment.scheduled_start_time)}
          </p>
        </div>
        <button
          onClick={() => void refreshFeed()}
          className="w-10 h-10 rounded-full bg-ink-50 border border-line flex items-center justify-center text-ink-800"
          title="Actualizar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Map */}
      <div className="relative h-[360px] w-full bg-ink-100">
        <MapaSeguimiento
          domicilio={
            appointment.lat != null && appointment.lng != null
              ? { lat: appointment.lat, lng: appointment.lng }
              : null
          }
          clinica={
            appointment.branch_lat != null && appointment.branch_lng != null
              ? { lat: appointment.branch_lat, lng: appointment.branch_lng }
              : null
          }
          destino={routeDestination}
          ruta={liveRoute}
          posicion={
            hasLiveDriver
              ? { lat: appointment.driver_lat as number, lng: appointment.driver_lng as number }
              : null
          }
          rumbo={rumbo}
          senalPerdida={gpsStale}
          etaTexto={liveRoute && !gpsStale ? formatRouteEta(liveRoute) : null}
          vistaClave={`${appointment.id}:${routeDestination?.kind ?? 'none'}`}
          seguirKey={seguirKey}
          className="rounded-none"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start pointer-events-none">
          {hasLiveDriver ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide shadow-lg border backdrop-blur ${
                gpsStale
                  ? 'bg-amber-50/95 text-amber-800 border-amber-200'
                  : 'bg-mint-50/95 text-mint-800 border-mint-200'
              }`}
            >
              {gpsStale ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3 animate-pulse" />}
              {gpsStale ? `Señal perdida · ${gpsAgeLabel(appointment.tracking_updated_at)}` : 'Chofer en vivo'}
            </span>
          ) : appointment.assigned_driver_id ? (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide shadow-lg border backdrop-blur bg-ink-50/95 text-ink-600 border-line">
              <WifiOff className="w-3 h-3" /> Esperando señal GPS
            </span>
          ) : null}
          {liveRoute && (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide shadow-lg border backdrop-blur bg-ink-900/90 text-white border-white/10">
              <Navigation className="w-3 h-3 text-brand-300" />
              {formatRouteEta(liveRoute)} · {formatRouteDistance(liveRoute.distanceKm)}
            </span>
          )}
          {routeLoading && !liveRoute && (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-wide shadow-lg border backdrop-blur bg-white/95 text-ink-600 border-line">
              <Loader2 className="w-3 h-3 animate-spin" /> Calculando ruta...
            </span>
          )}
        </div>
        {puedeNavegarSucursal && !navOpen && (
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            className="absolute right-3 bottom-16 h-10 px-3.5 rounded-full bg-brand-500 text-white shadow-brand flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide active:scale-95"
            title="Navegar a la sucursal"
          >
            <Compass className="w-4 h-4" /> Navegar
          </button>
        )}
        {hasLiveDriver && !puedeNavegarSucursal && (
          <button
            type="button"
            onClick={() => setSeguirKey((k) => k + 1)}
            className="absolute right-3 bottom-16 w-10 h-10 rounded-2xl bg-white text-ink-800 shadow-xl border border-line flex items-center justify-center"
            title="Centrar en el chofer"
          >
            <LocateFixed className="w-5 h-5" />
          </button>
        )}
        <div className="absolute bottom-8 left-3 right-3 bg-white/95 backdrop-blur rounded-2xl p-3 shadow-float border border-line flex items-center gap-3 pointer-events-none">
          <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[appointment.status]}`}>
            {APPOINTMENT_STATUS_LABELS[appointment.status]}
          </span>
          <span className="text-[10px] font-bold text-ink-600 flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 shrink-0" />
            {appointment.location_type === 'home_visit'
              ? appointment.address || 'Domicilio del cliente'
              : appointment.branch_name || 'Sucursal'}
          </span>
        </div>
      </div>

      <div className="relative z-20 -mt-5 rounded-t-[28px] bg-white px-4 pt-3 pb-28 flex flex-col gap-4 shadow-[0_-10px_28px_-18px_rgba(46,44,54,0.35)]">
        <div className="mx-auto w-10 h-1 rounded-full bg-ink-200 mb-1" />
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
          </div>
        )}

        {/* Progress */}
        {!isCancelled && (
          <div className="rappi-card p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500 mb-3">Avance de tu cita</p>
            <div className="flex flex-col gap-2">
              {STATUS_FLOW.map((status, idx) => {
                if (appointment.location_type === 'clinic' && ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(status)) {
                  return null;
                }
                const done = currentIndex >= idx;
                return (
                  <div key={status} className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-mint-500 text-white' : 'bg-ink-100 text-ink-300'}`}>
                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3 h-3" />}
                    </div>
                    <span className={`text-[11px] font-bold ${done ? 'text-ink-800' : 'text-ink-400'}`}>
                      {APPOINTMENT_STATUS_LABELS[status]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Driver card */}
        {appointment.driver_name && (
          <div className="bg-gradient-to-br from-brand-500 via-brand-500 to-brand-400 text-white rounded-3xl p-4 shadow-brand">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {appointment.driver_photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={appointment.driver_photo} alt={appointment.driver_name} className="w-12 h-12 rounded-2xl object-cover" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                    <Car className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase text-white/80 tracking-wider">Tu chofer</p>
                  <p className="font-bold text-sm truncate">{appointment.driver_name}</p>
                  <p className="text-[10px] font-bold text-white/80 truncate">
                    {appointment.driver_vehicle ?? 'Unidad móvil'}{appointment.driver_plate ? ` · ${appointment.driver_plate}` : ''}
                  </p>
                </div>
              </div>
              {appointment.driver_phone && (
                <a
                  href={`tel:${appointment.driver_phone}`}
                  className="w-10 h-10 rounded-2xl bg-white text-brand-600 flex items-center justify-center shrink-0"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
              {appointment.tracking_updated_at ? (
                <p className="text-[9px] font-bold text-white/80 flex items-center gap-1">
                  {gpsStale ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
                  {gpsStale
                    ? `Última señal: ${gpsAgeLabel(appointment.tracking_updated_at)}`
                    : `Ubicación en vivo · ${api.formatDateTime(appointment.tracking_updated_at)}`}
                </p>
              ) : appointment.driver_accepted_at ? (
                <p className="text-[9px] font-bold text-white/80 flex items-center gap-1">
                  <WifiOff className="w-3 h-3" /> Esperando que el chofer comparta su ubicación...
                </p>
              ) : (
                <p className="text-[9px] font-bold text-white/80 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> El chofer aún no confirma el traslado.
                </p>
              )}
              {liveRoute && (
                <span className="text-[9px] font-bold bg-white/20 rounded-full px-2 py-0.5">
                  Llega en {formatRouteEta(liveRoute)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Details */}
        <div className="rappi-card p-4 flex flex-col gap-2.5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500">Detalle de la cita</p>
          <div className="flex items-center gap-3">
            <PetImage src={appointment.pet_photo} alt={appointment.pet_name ?? 'Mascota'} className="w-11 h-11 rounded-2xl" />
            <div>
              <p className="font-bold text-xs text-ink-900">{appointment.pet_name}</p>
              <p className="text-[10px] font-bold text-ink-500">{appointment.service_summary}</p>
            </div>
          </div>
          <div className="text-[11px] font-bold text-ink-600 flex flex-col gap-1.5 pt-2 border-t border-line">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-ink-400" />
              {api.formatDateLong(appointment.scheduled_date)} · {api.formatTime(appointment.scheduled_start_time)} - {api.formatTime(appointment.scheduled_end_time)}
            </span>
            <span className="flex items-center gap-1.5">
              {appointment.location_type === 'home_visit' ? (
                <><MapPin className="w-3.5 h-3.5 text-ink-400 shrink-0" /> {appointment.address || 'Domicilio registrado'}</>
              ) : (
                <><Building2 className="w-3.5 h-3.5 text-ink-400 shrink-0" /> {appointment.branch_name} — {appointment.branch_address}</>
              )}
            </span>
            {appointment.assigned_vet_name && (
              <span className="flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-ink-400" /> {appointment.assigned_vet_name}
              </span>
            )}
            {appointment.location_type === 'home_visit' && Number(appointment.home_visit_fee ?? 0) > 0 && (
              <span className="flex items-center justify-between pt-2 border-t border-line">
                <span>
                  Visita a domicilio
                  {appointment.home_visit_distance_km != null
                    ? ` (${Number(appointment.home_visit_distance_km).toFixed(2)} km${
                        appointment.home_visit_extra_km
                          ? `, ${appointment.home_visit_extra_km} km extra`
                          : ''
                      })`
                    : ''}
                </span>
                <span className="font-bold text-ink-900">
                  {api.formatMoney(appointment.home_visit_fee)} + IVA
                </span>
              </span>
            )}
            <span className="flex items-center justify-between pt-2 border-t border-line">
              <span>Total estimado</span>
              <span className="font-bold text-ink-900 text-sm">{api.formatMoney(appointment.estimated_cost)}</span>
            </span>
          </div>
          {appointment.notes && (
            <p className="text-[10px] font-semibold text-ink-500 bg-ink-50 rounded-xl p-2.5">
              Notas: {appointment.notes}
            </p>
          )}
          {appointment.cancelled_reason && isCancelled && (
            <p className="text-[10px] font-semibold text-rose-600 bg-rose-50 rounded-xl p-2.5">
              Motivo de cancelación: {appointment.cancelled_reason}
            </p>
          )}
        </div>

        {/* Experiencia ampliada: sucursal, pago, calificación, incidencias, recurrencia */}
        <TrackingExtras appointment={appointment} />

        {/* Actions */}
        {tieneChofer && (
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="relative w-full rounded-full bg-ink-900 text-white py-3.5 px-4 flex items-center justify-center gap-2 text-xs font-bold hover:bg-ink-800 shadow-float"
          >
            <MessageCircle className="w-4 h-4" /> Mensaje al chofer
            {chatUnread > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center px-1 shadow">
                {chatUnread > 9 ? '9+' : chatUnread}
              </span>
            )}
          </button>
        )}

        {puedeNavegarSucursal && (
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            className="w-full rounded-full bg-brand-500 text-white py-3.5 px-4 flex items-center justify-center gap-2 text-xs font-bold hover:bg-brand-600 shadow-brand active:scale-[0.98] transition"
          >
            <Compass className="w-4 h-4" /> Navegar a la sucursal
          </button>
        )}

        {canSwitchModality && (
          <div className="flex gap-2">
            {appointment.location_type === 'home_visit' ? (
              <Button3D
                variant="outline"
                size="sm"
                fullWidth
                disabled={busy}
                onClick={() => handleSwitchModality('clinic')}
                icon={<Building2 className="w-4 h-4" />}
              >
                Cambiar a sucursal
              </Button3D>
            ) : (
              <Button3D
                variant="outline"
                size="sm"
                fullWidth
                disabled={busy}
                onClick={() => handleSwitchModality('home_visit')}
                icon={<MapPin className="w-4 h-4" />}
              >
                Cambiar a domicilio
              </Button3D>
            )}
          </div>
        )}

        {canCancel && (
          <div className="flex flex-col gap-2">
            <p className="text-[10px] font-semibold text-ink-500 bg-ink-50 border border-line rounded-2xl px-3 py-2">
              Puedes reprogramar o cancelar esta cita hasta 2 horas antes del horario agendado.
            </p>
            <Button3D
              variant="outline"
              size="sm"
              fullWidth
              disabled={busy}
              onClick={() => (showReschedule ? setShowReschedule(false) : openReschedule())}
              icon={<CalendarClock className="w-4 h-4" />}
            >
              {showReschedule ? 'Cerrar reprogramación' : 'Reprogramar cita'}
            </Button3D>

            {showReschedule && (
              <div className="rappi-card p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-500 flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5" /> Elegir nuevo horario
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowReschedule(false)}
                    className="w-7 h-7 rounded-lg bg-ink-100 text-ink-500 flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {rescheduleError && (
                  <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-2.5 text-[11px] font-bold flex items-start gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {rescheduleError}
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 block mb-1.5">
                    Nueva fecha
                  </label>
                  <input
                    type="date"
                    min={api.todayLocalISO()}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="w-full rounded-2xl border-2 border-line bg-white p-3 text-xs font-bold text-ink-800 outline-none focus:border-brand-400"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 block mb-1.5">
                    Horarios disponibles
                  </label>
                  {rescheduleLoading ? (
                    <div className="flex items-center justify-center gap-2 bg-ink-50 rounded-2xl py-4 text-ink-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span className="text-[10px] font-bold uppercase">Buscando horarios...</span>
                    </div>
                  ) : rescheduleSlots.length === 0 ? (
                    <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 text-[11px] font-bold">
                      No hay horarios disponibles para esa fecha. Prueba otro día.
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {rescheduleSlots.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setRescheduleTime(t)}
                          className={`py-2.5 rounded-2xl border-2 text-[11px] font-bold transition ${
                            rescheduleTime === t
                              ? 'bg-brand-500 border-brand-500 text-white shadow-brand'
                              : 'bg-white border-line text-ink-700'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button3D
                  variant="naranja"
                  size="sm"
                  fullWidth
                  disabled={rescheduleSaving || rescheduleLoading || !rescheduleDate || !rescheduleTime}
                  onClick={() => void handleReschedule()}
                  icon={rescheduleSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                >
                  {rescheduleSaving ? 'Guardando...' : 'Confirmar nuevo horario'}
                </Button3D>
              </div>
            )}
          </div>
        )}

        {canCancel && (
          <Button3D
            variant="outline"
            size="sm"
            fullWidth
            disabled={busy}
            onClick={handleCancel}
            className="text-rose-600 border-rose-200"
            icon={<XCircle className="w-4 h-4" />}
          >
            Cancelar cita
          </Button3D>
        )}

        {appointment.status === 'completed' && (
          <div className="bg-mint-50 border-2 border-mint-200 rounded-3xl p-4 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto text-mint-500" />
            <p className="font-bold text-sm text-mint-800 mt-2">Cita completada</p>
            <p className="text-[11px] font-semibold text-mint-700">
              Revisa el historial clínico y recetas de tu mascota en el inicio.
            </p>
          </div>
        )}
      </div>

      {/* Barra fija estilo Uber/Rappi: Mensaje, Llamar, Navegar/Compartir */}
      {!isCancelled && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 bg-white/95 backdrop-blur border-t border-line px-4 pt-2.5 pb-safe">
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              disabled={!tieneChofer}
              onClick={() => setChatOpen(true)}
              className="relative h-12 rounded-2xl bg-ink-900 text-white flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wide disabled:opacity-35 active:scale-95 transition"
            >
              <MessageCircle className="w-4 h-4" />
              Mensaje
              {chatUnread > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center px-1">
                  {chatUnread > 9 ? '9+' : chatUnread}
                </span>
              )}
            </button>
            <a
              href={appointment.driver_phone ? `tel:${appointment.driver_phone}` : undefined}
              className={`h-12 rounded-2xl border border-line bg-white text-ink-800 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wide ${
                !appointment.driver_phone ? 'pointer-events-none opacity-35' : ''
              }`}
            >
              <Phone className="w-4 h-4" />
              Llamar
            </a>
            {puedeNavegarSucursal ? (
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                className="h-12 rounded-2xl bg-brand-500 text-white flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wide active:scale-95 transition shadow-brand"
              >
                <Compass className="w-4 h-4" />
                Navegar
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleQuickShare()}
                className="h-12 rounded-2xl bg-brand-500 text-white flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wide active:scale-95 transition shadow-brand"
              >
                <Share2 className="w-4 h-4" />
                Compartir
              </button>
            )}
            <Link
              href="/client/pets"
              className="h-12 rounded-2xl border border-line bg-white text-ink-800 flex flex-col items-center justify-center gap-0.5 text-[9px] font-bold uppercase tracking-wide active:scale-95 transition"
            >
              <Dog className="w-4 h-4" />
              Inicio
            </Link>
          </div>
        </div>
      )}

      {navOpen && puedeNavegarSucursal && sucursalPoint && (
        <MapaNavegacion
          posicionGps={clientPos}
          rumboGps={null}
          destino={sucursalPoint}
          tipoDestino="dropoff"
          etiquetaDestino="Ir a la sucursal"
          titulo={appointment.branch_name ?? 'Sucursal'}
          direccion={appointment.branch_address ?? ''}
          onClose={() => setNavOpen(false)}
          gpsError={navGpsError}
          muted={navMuted}
          onToggleMuted={() => setNavMuted((m) => !m)}
        />
      )}

      <ChatTraslado
        open={chatOpen && tieneChofer}
        onClose={() => setChatOpen(false)}
        appointmentId={appointmentId}
        currentUserId={profile?.id ?? null}
        titulo={appointment.driver_name ? `Mensajes · ${appointment.driver_name}` : 'Mensajes del traslado'}
        subtitulo={appointment.pet_name ? `Traslado de ${appointment.pet_name}` : 'Chat directo con el chofer'}
      />
    </div>
  );
}

export default function ClientTrackingPage() {
  return (
    <GoogleMapsProvider>
      <TrackingContent />
    </GoogleMapsProvider>
  );
}

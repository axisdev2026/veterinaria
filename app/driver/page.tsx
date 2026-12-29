'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { Marker } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { PetImage } from '@/components/ui/PetImage';
import { Button3D } from '@/components/ui/Button3D';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import MyEarningsCard from '@/components/hr/MyEarningsCard';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { createClient } from '@/lib/supabase/client';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
  type AppointmentStatus,
  type FeedAppointment,
} from '@/lib/operations/types';
import {
  Car,
  CheckCircle2,
  Clock,
  Dog,
  Loader2,
  LogOut,
  MapPin,
  Navigation,
  Phone,
  PlayCircle,
  AlertCircle,
  RefreshCw,
  Home,
  Building2,
  User,
} from 'lucide-react';

const DRIVER_NEXT_STATUS: Partial<Record<AppointmentStatus, { status: AppointmentStatus; label: string }>> = {
  driver_assigned: { status: 'in_transit', label: 'Iniciar traslado' },
  in_transit: { status: 'arrived_at_home', label: 'Llegué al domicilio' },
  arrived_at_home: { status: 'picked_up', label: 'Mascota recogida' },
  picked_up: { status: 'arrived_at_clinic', label: 'Llegué a la clínica' },
};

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
    sendTracking,
  } = useOperations();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [myPos, setMyPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'requesting' | 'active' | 'denied' | 'error'>('idle');
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const myAppointments = useMemo(() => {
    if (!profile) return [];
    return feed
      .filter((a) => a.assigned_driver_id === profile.id)
      .sort((a, b) => {
        const aActive = ACTIVE_STATUSES.includes(a.status) ? 0 : 1;
        const bActive = ACTIVE_STATUSES.includes(b.status) ? 0 : 1;
        if (aActive !== bActive) return aActive - bActive;
        return `${a.scheduled_date}${a.scheduled_start_time}`.localeCompare(`${b.scheduled_date}${b.scheduled_start_time}`);
      });
  }, [feed, profile]);

  const activeList = useMemo(
    () => myAppointments.filter((a) => ACTIVE_STATUSES.includes(a.status)),
    [myAppointments]
  );

  const completedRides = useMemo(
    () => myAppointments.filter((a) => a.status === 'completed').length,
    [myAppointments]
  );

  useEffect(() => {
    if (!selectedId && activeList.length > 0) setSelectedId(activeList[0].id);
  }, [activeList, selectedId]);

  const selected = activeList.find((a) => a.id === selectedId) ?? activeList[0] ?? myAppointments[0] ?? null;

  const shouldTrack = selected ? ['in_transit', 'arrived_at_home', 'picked_up'].includes(selected.status) : false;

  const pushLocation = useCallback(
    async (lat: number, lng: number) => {
      if (!selected) return;
      try {
        await sendTracking(selected.id, lat, lng);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'No se pudo enviar la ubicación.');
      }
    },
    [selected, sendTracking]
  );

  const startGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsMessage('Este dispositivo no soporta geolocalización.');
      return;
    }
    setGpsStatus('requesting');
    setGpsMessage('Solicitando permiso de ubicación...');
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setGpsStatus('active');
        setGpsMessage('GPS activo compartiendo tu ubicación.');
        setMyPos({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (err) => {
        setGpsStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'error');
        setGpsMessage(
          err.code === err.PERMISSION_DENIED
            ? 'Permiso de ubicación denegado. Actívalo en tu navegador para compartir tu ubicación.'
            : 'No se pudo obtener tu ubicación.'
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const stopGps = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setGpsStatus('idle');
    setGpsMessage(null);
  };

  // Enviar ubicación real al servidor cada 8 segundos mientras hay traslado activo.
  useEffect(() => {
    if (!shouldTrack || !myPos) return;
    void pushLocation(myPos.lat, myPos.lng);
    const interval = setInterval(() => {
      void pushLocation(myPos.lat, myPos.lng);
    }, 8000);
    return () => clearInterval(interval);
  }, [shouldTrack, myPos, pushLocation]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);

  const handleAdvance = async (appt: FeedAppointment) => {
    const next = DRIVER_NEXT_STATUS[appt.status];
    if (!next) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await setStatus(appt.id, next.status, `Chofer: ${next.label}`);
      setSuccess(`Estado actualizado: ${APPOINTMENT_STATUS_LABELS[next.status]}`);
      if (next.status === 'in_transit' && gpsStatus === 'idle') startGps();
      if (next.status === 'arrived_at_clinic') {
        stopGps();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  const mapCenter = myPos
    ? myPos
    : selected?.lat && selected?.lng
    ? { lat: selected.lat, lng: selected.lng }
    : selected?.branch_lat && selected?.branch_lng
    ? { lat: selected.branch_lat, lng: selected.branch_lng }
    : { lat: 19.3824, lng: -99.1762 };

  if (profileLoading || (feedLoading && feed.length === 0)) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
        <p className="text-xs font-black uppercase tracking-wider text-slate-400">Cargando panel de chofer...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
        <AlertCircle className="w-10 h-10 text-amber-400" />
        <p className="font-black">No se pudo cargar tu perfil.</p>
        <Button3D variant="outline" size="sm" onClick={handleLogout}>Ir al inicio de sesión</Button3D>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans pb-10">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shrink-0">
            <Car className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wider text-cyan-400">Chofer · Unidad móvil</p>
            <p className="text-sm font-black truncate">{profile.full_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <NotificationCenter variant="driver" panelSide="right" />
          <button
            onClick={() => void refreshFeed()}
            className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300"
            title="Actualizar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleLogout}
            className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 flex flex-col gap-4">
        {(error || feedError) && (
          <div className="bg-rose-950/60 border border-rose-700 text-rose-200 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error || feedError}
          </div>
        )}
        {success && (
          <div className="bg-emerald-950/60 border border-emerald-700 text-emerald-200 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
          </div>
        )}

        {/* Vehicle info */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-800 flex items-center justify-center text-cyan-400">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">Mi unidad</p>
              <p className="text-sm font-black">{profile.vehicle_model || 'Sin vehículo registrado'}</p>
              <p className="text-[11px] font-bold text-slate-400">{profile.license_plate || 'Sin placas'}</p>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
            {activeList.length} activa(s)
          </span>
        </div>

        {/* Appointment selector */}
        {myAppointments.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
            <Navigation className="w-10 h-10 mx-auto text-slate-600" />
            <p className="font-black text-sm mt-3">No tienes citas asignadas</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">
              Cuando el administrador te asigne una visita a domicilio, aparecerá aquí en tiempo real.
            </p>
          </div>
        ) : (
          <>
            {myAppointments.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {myAppointments.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => setSelectedId(a.id)}
                    className={`shrink-0 px-3 py-2 rounded-2xl border text-left transition ${
                      selected?.id === a.id
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    <p className="text-[11px] font-black">{a.pet_name}</p>
                    <p className="text-[9px] font-bold opacity-80">{api.formatTime(a.scheduled_start_time)} · {APPOINTMENT_STATUS_LABELS[a.status]}</p>
                  </button>
                ))}
              </div>
            )}

            {selected && (
              <>
                {/* Status card */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <PetImage
                        src={selected.pet_photo}
                        alt={selected.pet_name ?? 'Mascota'}
                        className="w-14 h-14 rounded-2xl"
                        iconClassName="w-6 h-6 text-slate-400"
                        fallbackClassName="bg-slate-800"
                      />
                      <div className="min-w-0">
                        <p className="text-base font-black truncate">{selected.pet_name}</p>
                        <p className="text-[11px] font-bold text-slate-400">
                          {selected.species ?? 'Mascota'} · {selected.breed ?? 'Sin raza'}
                        </p>
                        <p className="text-[11px] font-bold text-slate-500 truncate">{selected.service_summary}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[selected.status]}`}>
                      {APPOINTMENT_STATUS_LABELS[selected.status]}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-slate-300">
                    <div className="bg-slate-800/70 rounded-2xl p-3 flex items-start gap-2">
                      <User className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-500 text-[9px] font-black uppercase">Cliente</p>
                        <p>{selected.owner_name}</p>
                      </div>
                    </div>
                    <div className="bg-slate-800/70 rounded-2xl p-3 flex items-start gap-2">
                      <Clock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-500 text-[9px] font-black uppercase">Horario</p>
                        <p>{api.formatDateLong(selected.scheduled_date)} · {api.formatTime(selected.scheduled_start_time)}</p>
                      </div>
                    </div>
                    <div className="bg-slate-800/70 rounded-2xl p-3 flex items-start gap-2 sm:col-span-2">
                      <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-500 text-[9px] font-black uppercase">
                          {selected.status === 'picked_up' || selected.status === 'arrived_at_clinic' ? 'Destino: clínica' : 'Dirección de recolección'}
                        </p>
                        <p>{selected.status === 'picked_up' || selected.status === 'arrived_at_clinic'
                          ? `${selected.branch_name ?? 'Sucursal'} — ${selected.branch_address ?? ''}`
                          : selected.address || selected.owner_address || 'Sin dirección'}</p>
                      </div>
                    </div>
                    {selected.notes && (
                      <div className="bg-amber-950/40 border border-amber-800/60 rounded-2xl p-3 sm:col-span-2 text-amber-200 text-[11px] font-semibold">
                        Notas: {selected.notes}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {selected.owner_phone && (
                      <a href={`tel:${selected.owner_phone}`} className="flex-1">
                        <Button3D variant="outline" size="sm" fullWidth icon={<Phone className="w-4 h-4" />}>
                          Llamar cliente
                        </Button3D>
                      </a>
                    )}
                    {selected.lat && selected.lng && (
                      <a
                        href={
                          (selected.status === 'picked_up' || selected.status === 'arrived_at_home'
                            ? `https://www.google.com/maps/dir/?api=1&destination=${selected.branch_lat ?? selected.lat},${selected.branch_lng ?? selected.lng}`
                            : `https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`)
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1"
                      >
                        <Button3D variant="outline" size="sm" fullWidth icon={<Navigation className="w-4 h-4" />}>
                          Abrir ruta
                        </Button3D>
                      </a>
                    )}
                  </div>

                  {/* Advance status */}
                  {DRIVER_NEXT_STATUS[selected.status] ? (
                    <Button3D
                      variant="blue"
                      size="md"
                      fullWidth
                      disabled={busy}
                      onClick={() => void handleAdvance(selected)}
                      icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                    >
                      {DRIVER_NEXT_STATUS[selected.status]!.label}
                    </Button3D>
                  ) : selected.status === 'arrived_at_clinic' ? (
                    <div className="bg-emerald-950/50 border border-emerald-700 text-emerald-200 rounded-2xl p-3 text-xs font-bold text-center">
                      Mascota entregada en clínica. El equipo veterinario ya fue notificado.
                    </div>
                  ) : selected.status === 'pending' || selected.status === 'confirmed' ? (
                    <div className="bg-amber-950/40 border border-amber-800 text-amber-200 rounded-2xl p-3 text-xs font-bold text-center">
                      La clínica aún debe confirmar la cita antes de iniciar el traslado.
                    </div>
                  ) : selected.status === 'completed' ? (
                    <div className="bg-slate-800 text-slate-300 rounded-2xl p-3 text-xs font-bold text-center">
                      Servicio completado.
                    </div>
                  ) : null}
                </div>

                {/* GPS + map */}
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-wider text-cyan-400">GPS en tiempo real</p>
                      <p className="text-[11px] font-bold text-slate-400">
                        {gpsMessage || 'Comparte tu ubicación durante el traslado.'}
                      </p>
                    </div>
                    <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full ${
                      gpsStatus === 'active'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-700'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {gpsStatus === 'active' ? 'En línea' : 'Sin compartir'}
                    </span>
                  </div>

                  <div className="h-64 rounded-2xl overflow-hidden bg-slate-800">
                    <MapaBase
                      centro={mapCenter}
                      zoom={13}
                      style={{ height: '100%', minHeight: '256px', borderRadius: '16px' }}
                    >
                      <>
                        {selected.lat && selected.lng && (
                          <Marker position={{ lat: selected.lat, lng: selected.lng }} label="🏠" />
                        )}
                        {selected.branch_lat && selected.branch_lng && (
                          <Marker position={{ lat: selected.branch_lat, lng: selected.branch_lng }} label="🏥" />
                        )}
                        {(myPos || (selected.driver_lat && selected.driver_lng)) && (
                          <Marker
                            position={myPos ?? { lat: selected.driver_lat!, lng: selected.driver_lng! }}
                            label="🚗"
                          />
                        )}
                      </>
                    </MapaBase>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    {gpsStatus === 'active' ? (
                      <Button3D variant="outline" size="sm" fullWidth onClick={stopGps}>
                        Detener GPS
                      </Button3D>
                    ) : (
                      <Button3D variant="blue" size="sm" fullWidth onClick={startGps} icon={<Navigation className="w-4 h-4" />}>
                        {gpsStatus === 'requesting' ? 'Solicitando...' : 'Activar GPS'}
                      </Button3D>
                    )}
                  </div>
                  {!shouldTrack && (
                    <p className="text-[10px] font-semibold text-slate-500">
                      El GPS se comparte cuando el traslado está en curso (en camino, en domicilio o con la mascota recogida).
                    </p>
                  )}
                </div>
              </>
            )}
          </>
        )}

        <MyEarningsCard theme="dark" refreshKey={completedRides} />
      </main>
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

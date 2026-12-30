'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { PetImage } from '@/components/ui/PetImage';
import * as api from '@/lib/operations/api';
import { fetchDrivingRoute, formatRouteDistance, formatRouteEta, isGpsStale, type DrivingRoute, type RoutePoint } from '@/lib/operations/route';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
  type SharedTracking,
} from '@/lib/operations/types';
import {
  AlertCircle,
  Building2,
  Car,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  PawPrint,
  Phone,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';

const MapaSeguimiento = dynamic(() => import('@/components/tracking/MapaSeguimiento'), {
  ssr: false,
  loading: () => (
    <div className="h-[300px] w-full rounded-3xl bg-ink-100 flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-brand-500" />
    </div>
  ),
});

const FLOW: AppointmentStatus[] = [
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

function SharedTrackingContent() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [data, setData] = useState<SharedTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [route, setRoute] = useState<DrivingRoute | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.fetchSharedTracking(token);
      setData(result);
      setError(result ? null : 'Este enlace ya no está disponible.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el seguimiento.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  // Actualización en vivo por polling (enlace público sin sesión).
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void load();
    }, 8000);
    return () => clearInterval(interval);
  }, [load]);

  const destino = useMemo<RoutePoint | null>(() => {
    if (!data) return null;
    if (['driver_assigned', 'in_transit', 'arrived_at_home'].includes(data.status)) {
      if (data.lat != null && data.lng != null) return { lat: data.lat, lng: data.lng };
    }
    if (['picked_up', 'arrived_at_clinic'].includes(data.status)) {
      if (data.branch_lat != null && data.branch_lng != null) return { lat: data.branch_lat, lng: data.branch_lng };
    }
    return null;
  }, [data]);

  useEffect(() => {
    if (!data || !destino || data.driver_lat == null || data.driver_lng == null) {
      setRoute(null);
      return;
    }
    let active = true;
    fetchDrivingRoute({ lat: data.driver_lat, lng: data.driver_lng }, destino)
      .then((r) => {
        if (active && r) setRoute(r);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [data?.driver_lat, data?.driver_lng, destino?.lat, destino?.lng, data?.status]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-50">
        <div className="flex flex-col items-center gap-3 text-ink-500">
          <Loader2 className="w-7 h-7 animate-spin text-brand-500" />
          <p className="text-xs font-black uppercase tracking-wider">Cargando seguimiento...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-ink-50 flex items-center justify-center p-6">
        <div className="rappi-card p-8 text-center max-w-sm">
          <AlertCircle className="w-10 h-10 mx-auto text-ink-300" />
          <p className="font-black text-ink-800 mt-3">{error || 'Enlace no disponible'}</p>
          <p className="text-xs font-semibold text-ink-500 mt-1">
            Pide al cliente un enlace nuevo de seguimiento.
          </p>
        </div>
      </div>
    );
  }

  const hasDriver = data.driver_lat != null && data.driver_lng != null;
  const stale = hasDriver && isGpsStale(data.tracking_updated_at);
  const isCancelled = data.status === 'cancelled';
  const currentIndex = FLOW.indexOf(data.status);
  const visibleFlow = FLOW.filter(
    (s) =>
      data.location_type === 'home_visit' ||
      !['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(s)
  );

  return (
    <div className="min-h-screen bg-ink-50 flex justify-center">
      <div className="w-full max-w-md bg-canvas min-h-screen flex flex-col shadow-2xl">
        <header className="bg-white sticky top-0 z-30 border-b border-line px-4 py-3 pt-safe flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-brand-500 text-white flex items-center justify-center shadow-brand shrink-0">
              <PawPrint className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] font-black uppercase tracking-widest text-brand-500">Seguimiento en vivo</p>
              <p className="text-sm font-black text-ink-900 truncate">
                {data.pet_name ?? 'Mascota'} · {data.service_summary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="w-10 h-10 rounded-full bg-canvas border border-line flex items-center justify-center text-ink-700 shrink-0"
            title="Actualizar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>

        <main className="px-4 py-4 flex flex-col gap-4 pb-8">
          <div className="relative rounded-3xl overflow-hidden border border-line shadow-card bg-white">
            <div className="h-[300px] w-full">
              <MapaSeguimiento
                domicilio={data.lat != null && data.lng != null ? { lat: data.lat, lng: data.lng } : null}
                clinica={
                  data.branch_lat != null && data.branch_lng != null
                    ? { lat: data.branch_lat, lng: data.branch_lng }
                    : null
                }
                destino={destino}
                ruta={route}
                posicion={hasDriver ? { lat: data.driver_lat as number, lng: data.driver_lng as number } : null}
                rumbo={data.driver_heading ?? 0}
                senalPerdida={stale}
                etaTexto={route && !stale ? formatRouteEta(route) : null}
                vistaClave={`${data.id}:${destino ? `${destino.lat},${destino.lng}` : 'none'}`}
                className="rounded-none"
              />
            </div>
            <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start pointer-events-none">
              {hasDriver ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wide border backdrop-blur ${
                    stale
                      ? 'bg-amber-50/95 text-amber-800 border-amber-200'
                      : 'bg-mint-50/95 text-mint-800 border-mint-200'
                  }`}
                >
                  {stale ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3 animate-pulse" />}
                  {stale ? 'Señal perdida' : 'Unidad en vivo'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wide border backdrop-blur bg-white/95 text-ink-600 border-line">
                  <Clock className="w-3 h-3" /> Esperando ubicación
                </span>
              )}
              {route && (
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[9px] font-black uppercase tracking-wide border backdrop-blur bg-ink-900/90 text-white border-white/10">
                  <Navigation className="w-3 h-3 text-brand-300" />
                  {formatRouteEta(route)} · {formatRouteDistance(route.distanceKm)}
                </span>
              )}
            </div>
          </div>

          <div className="rappi-card p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <PetImage src={data.pet_photo} alt={data.pet_name ?? 'Mascota'} className="w-11 h-11 rounded-2xl" />
                <div className="min-w-0">
                  <p className="font-black text-sm text-ink-900 truncate">{data.pet_name ?? 'Mascota'}</p>
                  <p className="text-[10px] font-bold text-ink-500 truncate">{data.service_summary}</p>
                </div>
              </div>
              <span
                className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                  APPOINTMENT_STATUS_COLORS[data.status]
                }`}
              >
                {APPOINTMENT_STATUS_LABELS[data.status]}
              </span>
            </div>
            <div className="text-[11px] font-bold text-ink-600 flex flex-col gap-1.5 pt-2 border-t border-line">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-ink-400" />
                {api.formatDateLong(data.scheduled_date)} · {api.formatTime(data.scheduled_start_time)}
              </span>
              <span className="flex items-start gap-1.5">
                {data.location_type === 'home_visit' ? (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" />
                    {data.address || 'Domicilio del cliente'}
                  </>
                ) : (
                  <>
                    <Building2 className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" />
                    {data.branch_name} — {data.branch_address}
                  </>
                )}
              </span>
              {data.branch_phone && data.location_type !== 'home_visit' && (
                <a href={`tel:${data.branch_phone}`} className="flex items-center gap-1.5 text-brand-600">
                  <Phone className="w-3.5 h-3.5" /> {data.branch_phone}
                </a>
              )}
            </div>
          </div>

          {data.driver_name && (
            <div className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-400 text-white p-4 shadow-brand flex items-center gap-3">
              {data.driver_photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.driver_photo} alt={data.driver_name} className="w-12 h-12 rounded-2xl object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                  <Car className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-white/80">Unidad asignada</p>
                <p className="font-black text-sm truncate">{data.driver_name}</p>
                <p className="text-[10px] font-bold text-white/80 truncate">
                  {data.driver_vehicle ?? 'Unidad móvil'}
                  {data.driver_plate ? ` · ${data.driver_plate}` : ''}
                </p>
              </div>
            </div>
          )}

          {!isCancelled && (
            <div className="rappi-card p-4">
              <p className="text-[10px] font-black uppercase tracking-widest text-brand-500 mb-3">Avance del servicio</p>
              <div className="flex flex-col gap-2">
                {visibleFlow.map((status) => {
                  const done = currentIndex >= FLOW.indexOf(status);
                  return (
                    <div key={status} className="flex items-center gap-2.5">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          done ? 'bg-mint-500 text-white' : 'bg-ink-100 text-ink-300'
                        }`}
                      >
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

          <p className="text-center text-[10px] font-bold text-ink-400">
            Enlace compartido por el cliente · Vet3D
          </p>
        </main>
      </div>
    </div>
  );
}

export default function SharedTrackingPage() {
  return (
    <GoogleMapsProvider>
      <SharedTrackingContent />
    </GoogleMapsProvider>
  );
}

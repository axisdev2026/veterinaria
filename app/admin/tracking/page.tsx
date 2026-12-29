'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { Marker, Polyline } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { PetImage } from '@/components/ui/PetImage';
import * as api from '@/lib/operations/api';
import { useOperations } from '@/lib/operations/OperationsContext';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
} from '@/lib/operations/types';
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
  Car,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Phone,
  Clock,
  Wifi,
  WifiOff,
  Radio,
} from 'lucide-react';

function TrackingContent() {
  const searchParams = useSearchParams();
  const { feed, staff, feedLoading, refreshFeed, refreshCatalog } = useOperations();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('appointmentId'));
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  const routeMetaRef = useRef<{ key: string; origin: RoutePoint | null; at: number }>({
    key: '',
    origin: null,
    at: 0,
  });
  const routeRequestRef = useRef(0);

  const drivers = useMemo(
    () => staff.filter((s) => s.role === 'driver'),
    [staff]
  );
  const isDriverOnline = (d: { is_online?: boolean | null; driver_status_updated_at?: string | null }) =>
    Boolean(d.is_online) && !isGpsStale(d.driver_status_updated_at, 60000);
  const onlineDrivers = useMemo(
    () => drivers.filter((d) => isDriverOnline(d)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drivers]
  );

  const trackable = useMemo(
    () =>
      feed
        .filter(
          (a) =>
            a.location_type === 'home_visit' &&
            (ACTIVE_STATUSES.includes(a.status) || a.status === 'completed') &&
            (a.assigned_driver_id || a.driver_lat)
        )
        .sort((a, b) => {
          const aActive = ACTIVE_STATUSES.includes(a.status) ? 0 : 1;
          const bActive = ACTIVE_STATUSES.includes(b.status) ? 0 : 1;
          if (aActive !== bActive) return aActive - bActive;
          return `${a.scheduled_date}T${a.scheduled_start_time}`.localeCompare(
            `${b.scheduled_date}T${b.scheduled_start_time}`
          );
        }),
    [feed]
  );

  const activeDrivers = useMemo(
    () =>
      trackable.filter(
        (a) => ACTIVE_STATUSES.includes(a.status) && a.driver_lat != null && a.driver_lng != null
      ),
    [trackable]
  );

  // Respaldo de sincronización en vivo mientras la pestaña está visible.
  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void refreshFeed();
    }, 5000);
    return () => clearInterval(interval);
  }, [refreshFeed]);

  useEffect(() => {
    if (!selectedId && trackable.length > 0) setSelectedId(trackable[0].id);
  }, [selectedId, trackable]);

  const selected = trackable.find((a) => a.id === selectedId) ?? trackable[0] ?? null;

  const routeDestination = useMemo<{ lat: number; lng: number; kind: 'pickup' | 'dropoff' } | null>(() => {
    if (!selected || !ACTIVE_STATUSES.includes(selected.status)) return null;
    if (selected.status === 'picked_up') {
      if (selected.branch_lat != null && selected.branch_lng != null) {
        return { lat: selected.branch_lat, lng: selected.branch_lng, kind: 'dropoff' };
      }
      return null;
    }
    if (selected.lat != null && selected.lng != null) {
      return { lat: selected.lat, lng: selected.lng, kind: 'pickup' };
    }
    return null;
  }, [selected]);

  // Ruta real + ETA del chofer seleccionado (OSRM).
  useEffect(() => {
    if (
      !selected ||
      !routeDestination ||
      selected.driver_lat == null ||
      selected.driver_lng == null
    ) {
      routeRequestRef.current += 1;
      routeMetaRef.current = { key: '', origin: null, at: 0 };
      setRoute(null);
      setRouteLoading(false);
      return;
    }
    const origin: RoutePoint = { lat: selected.driver_lat, lng: selected.driver_lng };
    const key = `${selected.id}:${routeDestination.kind}:${routeDestination.lat.toFixed(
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
        if (result) setRoute(result);
        setRouteLoading(false);
      })
      .catch(() => {
        if (requestId === routeRequestRef.current) setRouteLoading(false);
      });
  }, [
    selected?.id,
    selected?.status,
    selected?.driver_lat,
    selected?.driver_lng,
    routeDestination?.kind,
    routeDestination?.lat,
    routeDestination?.lng,
  ]);

  // Auto-focus: encuadrar ruta y marcadores del chofer seleccionado.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !window.google?.maps) return;
    const pts: RoutePoint[] = [];
    if (route) pts.push(...route.points);
    if (selected?.driver_lat != null && selected?.driver_lng != null) {
      pts.push({ lat: selected.driver_lat, lng: selected.driver_lng });
    }
    if (selected?.lat != null && selected?.lng != null) {
      pts.push({ lat: selected.lat, lng: selected.lng });
    }
    if (selected?.branch_lat != null && selected?.branch_lng != null) {
      pts.push({ lat: selected.branch_lat, lng: selected.branch_lng });
    }
    if (pts.length === 0) return;
    if (pts.length === 1) {
      map.panTo(pts[0]);
      return;
    }
    const bounds = new window.google.maps.LatLngBounds();
    pts.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, { top: 70, right: 48, bottom: 140, left: 48 });
  }, [
    selected?.id,
    selected?.driver_lat,
    selected?.driver_lng,
    selected?.lat,
    selected?.lng,
    selected?.branch_lat,
    selected?.branch_lng,
    route,
  ]);

  const center = useMemo(() => {
    if (selected?.driver_lat != null && selected?.driver_lng != null) {
      return { lat: selected.driver_lat, lng: selected.driver_lng };
    }
    if (selected?.lat != null && selected?.lng != null) return { lat: selected.lat, lng: selected.lng };
    if (selected?.branch_lat != null && selected?.branch_lng != null) {
      return { lat: selected.branch_lat, lng: selected.branch_lng };
    }
    return { lat: 19.3824, lng: -99.1762 };
  }, [selected]);

  const selectedGpsStale =
    selected?.driver_lat != null && isGpsStale(selected?.tracking_updated_at);

  return (
    <div className="flex flex-col lg:flex-row h-screen min-h-[650px] bg-white">
      {/* Sidebar */}
      <aside className="w-full lg:w-[400px] bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[45vh] lg:max-h-none">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">
              Flotilla en vivo
            </p>
            <h1 className="text-lg font-black text-slate-900">Rastreo GPS</h1>
            <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeDrivers.length > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'
                }`}
              />
              {activeDrivers.length} en ruta · {onlineDrivers.length} chofer(es) en línea
            </p>
          </div>
          <button
            onClick={() => {
              void refreshFeed();
              void refreshCatalog();
            }}
            className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200"
            title="Actualizar"
          >
            <RefreshCw className={`w-4 h-4 ${feedLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Estado de la flotilla */}
        <div className="px-3 pt-3">
          <div className="rounded-2xl bg-slate-950 text-white p-3">
            <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <Radio className="w-3 h-3 text-emerald-400" /> Choferes
            </p>
            {drivers.length === 0 ? (
              <p className="text-[10px] font-bold text-slate-400">Sin choferes registrados.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {drivers.map((d) => {
                  const activeTrip = trackable.find(
                    (a) => a.assigned_driver_id === d.id && ACTIVE_STATUSES.includes(a.status)
                  );
                  const onlineNow = isDriverOnline(d);
                  const tripLabel = !activeTrip
                    ? ''
                    : activeTrip.status === 'driver_assigned' && !activeTrip.driver_accepted_at
                    ? 'Por aceptar'
                    : activeTrip.status === 'driver_assigned'
                    ? 'Traslado asignado'
                    : 'En traslado';
                  return (
                    <div key={d.id} className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          onlineNow ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-black truncate">{d.full_name}</p>
                        <p className="text-[9px] font-bold text-slate-400 truncate">
                          {d.vehicle_model || 'Unidad móvil'}
                          {d.license_plate ? ` · ${d.license_plate}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-[8px] font-black uppercase ${
                            activeTrip
                              ? 'text-cyan-300'
                              : onlineNow
                              ? 'text-emerald-300'
                              : 'text-slate-500'
                          }`}
                        >
                          {activeTrip ? tripLabel : onlineNow ? 'Disponible' : 'Desconectado'}
                        </p>
                        {d.driver_status_updated_at && (
                          <p className="text-[8px] font-bold text-slate-500">
                            {gpsAgeLabel(d.driver_status_updated_at)}
                          </p>
                        )}
                      </div>
                      {activeTrip && (
                        <button
                          type="button"
                          onClick={() => setSelectedId(activeTrip.id)}
                          className="shrink-0 rounded-full bg-emerald-500 text-slate-950 px-2 py-1 text-[8px] font-black uppercase"
                        >
                          Ver
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {feedLoading && trackable.length === 0 ? (
            <div className="flex items-center justify-center py-10 gap-2 text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs font-black">Cargando...</span>
            </div>
          ) : trackable.length === 0 ? (
            <div className="text-center py-10 px-4">
              <Navigation className="w-9 h-9 mx-auto text-slate-300" />
              <p className="text-xs font-black text-slate-600 mt-2">Sin citas con chofer</p>
              <p className="text-[10px] font-semibold text-slate-400 mt-1">
                Asigna un chofer a una visita a domicilio desde la Agenda de Citas.
              </p>
            </div>
          ) : (
            trackable.map((a) => {
              const isSelected = selected?.id === a.id;
              const hasGps = a.driver_lat != null && a.driver_lng != null;
              const stale = hasGps && isGpsStale(a.tracking_updated_at);
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`text-left p-3 rounded-2xl border-2 transition-all ${
                    isSelected
                      ? 'bg-pawsBlue-50 border-pawsBlue-500'
                      : 'bg-white border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          hasGps && !stale
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Car className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">
                          {a.pet_name} · {a.driver_name ?? 'Sin chofer'}
                        </p>
                        <p className="text-[10px] font-bold text-slate-500 truncate">
                          {a.owner_name} · {a.service_summary}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[a.status]}`}
                    >
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-[10px] font-bold text-slate-500">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {a.address || 'Domicilio'}
                    </span>
                    <span
                      className={`flex items-center gap-1 shrink-0 ${
                        !hasGps || stale ? 'text-amber-600' : 'text-emerald-600'
                      }`}
                    >
                      {!hasGps || stale ? (
                        <WifiOff className="w-3 h-3" />
                      ) : (
                        <Wifi className="w-3 h-3" />
                      )}
                      {!hasGps ? 'Sin GPS' : stale ? gpsAgeLabel(a.tracking_updated_at) : 'En vivo'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Map */}
      <div className="flex-1 relative min-h-[350px]">
        <MapaBase
          centro={center}
          zoom={13}
          style={{ height: '100%', minHeight: '350px', borderRadius: 0 }}
          className="rounded-none"
          onLoad={(map) => {
            mapRef.current = map;
          }}
          onUnmount={() => {
            mapRef.current = null;
          }}
        >
          <>
            {route && route.points.length >= 2 && (
              <Polyline
                path={route.points}
                options={{
                  strokeColor: '#0284c7',
                  strokeOpacity: 0.9,
                  strokeWeight: 5,
                }}
              />
            )}
            {trackable.map((a) =>
              a.driver_lat && a.driver_lng ? (
                <Marker
                  key={`driver-${a.id}`}
                  position={{ lat: a.driver_lat, lng: a.driver_lng }}
                  label="🚗"
                  onClick={() => setSelectedId(a.id)}
                />
              ) : null
            )}
            {selected?.lat && selected?.lng && (
              <Marker position={{ lat: selected.lat, lng: selected.lng }} label="🏠" />
            )}
            {selected?.branch_lat && selected?.branch_lng && (
              <Marker position={{ lat: selected.branch_lat, lng: selected.branch_lng }} label="🏥" />
            )}
          </>
        </MapaBase>

        {/* Indicadores en vivo sobre el mapa */}
        {selected && (
          <div className="absolute top-4 left-4 flex flex-col gap-1.5 items-start">
            {selected.driver_lat != null ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wide shadow-lg border backdrop-blur ${
                  selectedGpsStale
                    ? 'bg-amber-50/95 text-amber-800 border-amber-200'
                    : 'bg-emerald-50/95 text-emerald-800 border-emerald-200'
                }`}
              >
                {selectedGpsStale ? (
                  <WifiOff className="w-3 h-3" />
                ) : (
                  <Wifi className="w-3 h-3 animate-pulse" />
                )}
                {selectedGpsStale
                  ? `Última señal ${gpsAgeLabel(selected.tracking_updated_at)}`
                  : 'GPS en vivo'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wide shadow-lg border backdrop-blur bg-slate-50/95 text-slate-600 border-slate-200">
                <WifiOff className="w-3 h-3" /> Esperando señal GPS
              </span>
            )}
            {route && (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wide shadow-lg border backdrop-blur bg-slate-950/90 text-white border-white/10">
                <Navigation className="w-3 h-3 text-cyan-300" />
                {formatRouteEta(route)} · {formatRouteDistance(route.distanceKm)}
              </span>
            )}
            {routeLoading && !route && (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[9px] font-black uppercase tracking-wide shadow-lg border backdrop-blur bg-white/95 text-slate-600 border-slate-200">
                <Loader2 className="w-3 h-3 animate-spin" /> Calculando ruta...
              </span>
            )}
          </div>
        )}

        {selected && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white/95 backdrop-blur rounded-3xl p-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <PetImage
                  src={selected.pet_photo}
                  alt={selected.pet_name ?? 'Mascota'}
                  className="w-10 h-10 rounded-2xl"
                />
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">{selected.pet_name}</p>
                  <p className="text-[10px] font-bold text-slate-500 truncate">
                    {selected.driver_name ?? 'Sin chofer asignado'}
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[selected.status]}`}
              >
                {APPOINTMENT_STATUS_LABELS[selected.status]}
              </span>
            </div>
            <div className="mt-3 flex flex-col gap-1.5 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />{' '}
                {selected.address || 'Domicilio'}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                {api.formatTime(selected.scheduled_start_time)} ·{' '}
                {selected.tracking_updated_at
                  ? `GPS ${api.formatDateTime(selected.tracking_updated_at)}`
                  : 'Sin señal GPS'}
              </span>
              {selected.driver_accepted_at ? (
                <span className="flex items-center gap-1.5 text-emerald-700">
                  <Navigation className="w-3 h-3 shrink-0" /> Chofer aceptó el traslado
                </span>
              ) : selected.assigned_driver_id ? (
                <span className="flex items-center gap-1.5 text-amber-700">
                  <Clock className="w-3 h-3 shrink-0" /> Esperando aceptación del chofer
                </span>
              ) : null}
              {selected.owner_phone && (
                <a href={`tel:${selected.owner_phone}`} className="flex items-center gap-1.5 text-pawsBlue-600">
                  <Phone className="w-3 h-3 shrink-0" /> {selected.owner_phone}
                </a>
              )}
              {selected.driver_phone && (
                <a href={`tel:${selected.driver_phone}`} className="flex items-center gap-1.5 text-slate-700">
                  <Phone className="w-3 h-3 shrink-0" /> Chofer: {selected.driver_phone}
                </a>
              )}
              {selected.driver_lat != null && selected.driver_lng != null && (
                <span className="text-emerald-700">
                  Coordenadas: {selected.driver_lat.toFixed(5)}, {selected.driver_lng.toFixed(5)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminTrackingPage() {
  return (
    <GoogleMapsProvider>
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-screen">
            <Loader2 className="w-6 h-6 animate-spin text-pawsBlue-500" />
          </div>
        }
      >
        <TrackingContent />
      </Suspense>
    </GoogleMapsProvider>
  );
}

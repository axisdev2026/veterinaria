'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { Marker } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { PetImage } from '@/components/ui/PetImage';
import * as api from '@/lib/operations/api';
import { useOperations } from '@/lib/operations/OperationsContext';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
} from '@/lib/operations/types';
import { Car, Dog, Loader2, MapPin, Navigation, RefreshCw, Phone, Clock } from 'lucide-react';

function TrackingContent() {
  const searchParams = useSearchParams();
  const { feed, feedLoading, refreshFeed } = useOperations();
  const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('appointmentId'));

  const trackable = useMemo(
    () =>
      feed.filter(
        (a) =>
          a.location_type === 'home_visit' &&
          (ACTIVE_STATUSES.includes(a.status) || a.status === 'completed') &&
          (a.assigned_driver_id || a.driver_lat)
      ),
    [feed]
  );

  const activeDrivers = useMemo(
    () => trackable.filter((a) => ACTIVE_STATUSES.includes(a.status) && a.driver_lat && a.driver_lng),
    [trackable]
  );

  useEffect(() => {
    if (!selectedId && trackable.length > 0) setSelectedId(trackable[0].id);
  }, [selectedId, trackable]);

  const selected = trackable.find((a) => a.id === selectedId) ?? trackable[0] ?? null;

  const center = useMemo(() => {
    if (selected?.driver_lat && selected?.driver_lng) return { lat: selected.driver_lat, lng: selected.driver_lng };
    if (selected?.lat && selected?.lng) return { lat: selected.lat, lng: selected.lng };
    if (selected?.branch_lat && selected?.branch_lng) return { lat: selected.branch_lat, lng: selected.branch_lng };
    return { lat: 19.3824, lng: -99.1762 };
  }, [selected]);

  return (
    <div className="flex flex-col lg:flex-row h-screen min-h-[650px] bg-white">
      {/* Sidebar */}
      <aside className="w-full lg:w-96 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col max-h-[45vh] lg:max-h-none">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Flotilla en vivo</p>
            <h1 className="text-lg font-black text-slate-900">Rastreo GPS</h1>
            <p className="text-[10px] font-bold text-slate-500">{activeDrivers.length} unidad(es) en ruta</p>
          </div>
          <button
            onClick={() => void refreshFeed()}
            className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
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
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`text-left p-3 rounded-2xl border-2 transition-all ${
                    isSelected ? 'bg-pawsBlue-50 border-pawsBlue-500' : 'bg-white border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <Car className="w-4 h-4 text-slate-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">{a.pet_name} · {a.driver_name ?? 'Sin chofer'}</p>
                        <p className="text-[10px] font-bold text-slate-500 truncate">{a.owner_name} · {a.service_summary}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[a.status]}`}>
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2 text-[10px] font-bold text-slate-500">
                    <span className="flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" /> {a.address || 'Domicilio'}
                    </span>
                    <span className={`flex items-center gap-1 shrink-0 ${a.driver_lat ? 'text-emerald-600' : 'text-slate-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${a.driver_lat ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {a.driver_lat ? 'GPS' : 'Sin GPS'}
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
        <MapaBase centro={center} zoom={13} style={{ height: '100%', minHeight: '350px', borderRadius: 0 }} className="rounded-none">
          <>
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

        {selected && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 bg-white/95 backdrop-blur rounded-3xl p-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PetImage src={selected.pet_photo} alt={selected.pet_name ?? 'Mascota'} className="w-10 h-10 rounded-2xl" />
                <div>
                  <p className="text-xs font-black text-slate-900">{selected.pet_name}</p>
                  <p className="text-[10px] font-bold text-slate-500">{selected.driver_name ?? 'Sin chofer asignado'}</p>
                </div>
              </div>
              <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[selected.status]}`}>
                {APPOINTMENT_STATUS_LABELS[selected.status]}
              </span>
            </div>
            <div className="mt-3 flex flex-col gap-1.5 text-[10px] font-bold text-slate-600">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" /> {selected.address || 'Domicilio'}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                {api.formatTime(selected.scheduled_start_time)} · {selected.tracking_updated_at ? `GPS ${api.formatDateTime(selected.tracking_updated_at)}` : 'Sin señal GPS'}
              </span>
              {selected.owner_phone && (
                <a href={`tel:${selected.owner_phone}`} className="flex items-center gap-1.5 text-pawsBlue-600">
                  <Phone className="w-3 h-3 shrink-0" /> {selected.owner_phone}
                </a>
              )}
              {selected.driver_lat && selected.driver_lng && (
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

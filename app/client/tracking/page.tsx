'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Button3D } from '@/components/ui/Button3D';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
} from '@/lib/operations/types';
import { Navigation, Loader2, MapPin, Clock, CalendarPlus, ChevronRight } from 'lucide-react';
import { gpsAgeLabel, isGpsStale } from '@/lib/operations/route';

export default function ClientTrackingIndexPage() {
  const { feed, feedLoading } = useOperations();

  const tracked = useMemo(
    () =>
      feed
        .filter((a) => ACTIVE_STATUSES.includes(a.status) || a.status === 'completed')
        .slice(0, 8),
    [feed]
  );

  return (
    <div className="flex flex-col gap-4 pb-4">
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Rastreo en vivo</p>
        <h1 className="text-2xl font-black text-ink-900 tracking-tight">Tus servicios</h1>
        <p className="text-[11px] font-semibold text-ink-500 mt-0.5">
          Sigue el estado y la ubicación de tu mascota en tiempo real.
        </p>
      </div>

      {feedLoading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-ink-400">
          <Loader2 className="w-5 h-5 animate-spin text-brand-500" />
          <span className="text-xs font-black uppercase">Cargando...</span>
        </div>
      ) : tracked.length === 0 ? (
        <div className="rappi-card text-center py-10 px-4 border-dashed">
          <div className="w-14 h-14 mx-auto rounded-full bg-brand-50 text-brand-500 flex items-center justify-center">
            <Navigation className="w-7 h-7" />
          </div>
          <p className="font-black text-sm text-ink-800 mt-3">No tienes citas para rastrear</p>
          <p className="text-[11px] font-semibold text-ink-500 mt-1">
            Agenda una cita y podrás ver el recorrido del chofer.
          </p>
          <Link href="/client/request-service" className="inline-block mt-4">
            <Button3D variant="naranja" size="sm" icon={<CalendarPlus className="w-4 h-4" />}>
              Pedir cita
            </Button3D>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {tracked.map((appt) => {
            const activo = ACTIVE_STATUSES.includes(appt.status);
            return (
              <Link key={appt.id} href={`/client/tracking/${appt.id}`} className="block">
                <div className="rappi-card p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <PetImage
                        src={appt.pet_photo}
                        alt={appt.pet_name ?? 'Mascota'}
                        className="w-12 h-12 rounded-2xl"
                        iconClassName="w-5 h-5"
                        fallbackClassName="bg-ink-50"
                      />
                      <div className="min-w-0">
                        <p className="font-black text-sm text-ink-900 truncate">
                          {appt.pet_name} · {appt.service_summary}
                        </p>
                        <p className="text-[10px] font-bold text-ink-500 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" /> {api.formatDateLong(appt.scheduled_date)} ·{' '}
                          {api.formatTime(appt.scheduled_start_time)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                        APPOINTMENT_STATUS_COLORS[appt.status]
                      }`}
                    >
                      {APPOINTMENT_STATUS_LABELS[appt.status]}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-ink-50 px-3 py-2.5">
                    <span className="text-[10px] font-bold text-ink-600 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                      {appt.location_type === 'home_visit'
                        ? appt.address || 'Domicilio'
                        : appt.branch_name || 'Sucursal'}
                    </span>
                    <span className="text-[10px] font-black text-brand-600 flex items-center gap-1 shrink-0">
                      {activo ? 'Ver rastreo' : 'Ver detalle'} <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {appt.driver_name && (
                    <div className="flex items-center justify-between gap-2 text-[10px] font-black text-ink-700">
                      <span className="truncate">Chofer: {appt.driver_name}</span>
                      <span
                        className={`shrink-0 flex items-center gap-1 ${
                          appt.driver_lat != null && appt.driver_lng != null
                            ? isGpsStale(appt.tracking_updated_at)
                              ? 'text-amber-600'
                              : 'text-mint-600'
                            : 'text-ink-500'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            appt.driver_lat != null && appt.driver_lng != null
                              ? isGpsStale(appt.tracking_updated_at)
                                ? 'bg-amber-500'
                                : 'bg-mint-500 animate-pulse'
                              : 'bg-ink-300'
                          }`}
                        />
                        {appt.driver_lat != null && appt.driver_lng != null
                          ? isGpsStale(appt.tracking_updated_at)
                            ? gpsAgeLabel(appt.tracking_updated_at)
                            : 'En vivo'
                          : appt.driver_accepted_at
                          ? 'Conectando GPS...'
                          : 'Esperando aceptación'}
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

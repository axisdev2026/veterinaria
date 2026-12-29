'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
} from '@/lib/operations/types';
import { Navigation, Loader2, MapPin, Clock, CalendarPlus } from 'lucide-react';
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
        <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Rastreo GPS</p>
        <h1 className="text-xl font-black text-slate-900">Seguimiento de tus citas</h1>
        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
          Consulta el estado y la ubicación de tu mascota en tiempo real.
        </p>
      </div>

      {feedLoading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-black uppercase">Cargando...</span>
        </div>
      ) : tracked.length === 0 ? (
        <Card3D interactive={false} className="bg-white border-2 border-dashed border-pawsBlue-100 text-center py-10">
          <Navigation className="w-10 h-10 mx-auto text-pawsBlue-300" />
          <p className="font-black text-sm text-slate-800 mt-3">No tienes citas para rastrear</p>
          <p className="text-[11px] font-semibold text-slate-500 mt-1">Agenda una cita y podrás ver el recorrido del chofer.</p>
          <Link href="/client/request-service" className="inline-block mt-4">
            <Button3D variant="blue" size="sm" icon={<CalendarPlus className="w-4 h-4" />}>Pedir cita</Button3D>
          </Link>
        </Card3D>
      ) : (
        <div className="flex flex-col gap-2.5">
          {tracked.map((appt) => (
            <Link key={appt.id} href={`/client/tracking/${appt.id}`}>
              <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <PetImage src={appt.pet_photo} alt={appt.pet_name ?? 'Mascota'} className="w-11 h-11 rounded-2xl" />
                    <div className="min-w-0">
                      <p className="font-black text-sm text-slate-900 truncate">{appt.pet_name} · {appt.service_summary}</p>
                      <p className="text-[10px] font-bold text-slate-500 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> {api.formatDateLong(appt.scheduled_date)} · {api.formatTime(appt.scheduled_start_time)}
                      </p>
                    </div>
                  </div>
                  <span className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[appt.status]}`}>
                    {APPOINTMENT_STATUS_LABELS[appt.status]}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {appt.location_type === 'home_visit' ? (appt.address || 'Domicilio') : (appt.branch_name || 'Sucursal')}
                  </span>
                  <span className="text-[10px] font-black text-pawsBlue-600 flex items-center gap-1 shrink-0">
                    Ver rastreo <Navigation className="w-3 h-3" />
                  </span>
                </div>
                {appt.driver_name && (
                  <div className="bg-pawsBlue-50 rounded-2xl p-2.5 text-[10px] font-black text-pawsBlue-700 flex items-center justify-between gap-2">
                    <span className="truncate">Chofer: {appt.driver_name}</span>
                    <span
                      className={`shrink-0 flex items-center gap-1 ${
                        appt.driver_lat != null && appt.driver_lng != null
                          ? isGpsStale(appt.tracking_updated_at)
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                          : 'text-slate-500'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          appt.driver_lat != null && appt.driver_lng != null
                            ? isGpsStale(appt.tracking_updated_at)
                              ? 'bg-amber-500'
                              : 'bg-emerald-500 animate-pulse'
                            : 'bg-slate-300'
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
              </Card3D>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { Marker } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { Button3D } from '@/components/ui/Button3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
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
} from 'lucide-react';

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
  const { feed, feedLoading, setStatus, changeModality, refreshFeed } = useOperations();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appointment = useMemo(
    () => feed.find((a) => a.id === appointmentId) ?? null,
    [feed, appointmentId]
  );

  useEffect(() => {
    void refreshFeed();
  }, [refreshFeed]);

  const center = useMemo(() => {
    if (!appointment) return { lat: 19.3824, lng: -99.1762 };
    if (appointment.driver_lat && appointment.driver_lng) {
      return { lat: appointment.driver_lat, lng: appointment.driver_lng };
    }
    if (appointment.location_type === 'home_visit' && appointment.lat && appointment.lng) {
      return { lat: appointment.lat, lng: appointment.lng };
    }
    if (appointment.branch_lat && appointment.branch_lng) {
      return { lat: appointment.branch_lat, lng: appointment.branch_lng };
    }
    return { lat: 19.3824, lng: -99.1762 };
  }, [appointment]);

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
      await changeModality(appointment.id, target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar la modalidad.');
    } finally {
      setBusy(false);
    }
  };

  if (feedLoading && !appointment) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 p-8">
        <Loader2 className="w-8 h-8 animate-spin text-pawsBlue-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando seguimiento...</p>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <AlertCircle className="w-10 h-10 text-slate-300" />
        <p className="font-black text-slate-800">No encontramos esta cita</p>
        <p className="text-xs font-semibold text-slate-500">Puede que pertenezca a otra cuenta o haya sido eliminada.</p>
        <Link href="/client/pets">
          <Button3D variant="blue" size="sm">Volver al inicio</Button3D>
        </Link>
      </div>
    );
  }

  const canCancel = ['pending', 'confirmed', 'driver_assigned'].includes(appointment.status);
  const canSwitchModality = ['pending', 'confirmed', 'driver_assigned'].includes(appointment.status);
  const currentIndex = STATUS_FLOW.indexOf(appointment.status);
  const isCancelled = appointment.status === 'cancelled';

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <Link
          href="/client/pets"
          className="w-9 h-9 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="text-center">
          <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Seguimiento de cita</p>
          <p className="text-xs font-black">{appointment.pet_name ?? 'Mascota'} · {api.formatTime(appointment.scheduled_start_time)}</p>
        </div>
        <button
          onClick={() => void refreshFeed()}
          className="w-9 h-9 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center"
          title="Actualizar"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Map */}
      <div className="relative h-[280px] w-full bg-slate-100">
        <MapaBase centro={center} zoom={14} className="rounded-none" style={{ height: '280px', minHeight: '280px', borderRadius: 0 }}>
          <>
            {appointment.lat && appointment.lng && (
              <Marker position={{ lat: appointment.lat, lng: appointment.lng }} label="🏠" />
            )}
            {appointment.branch_lat && appointment.branch_lng && (
              <Marker position={{ lat: appointment.branch_lat, lng: appointment.branch_lng }} label="🏥" />
            )}
            {appointment.driver_lat && appointment.driver_lng && (
              <Marker position={{ lat: appointment.driver_lat, lng: appointment.driver_lng }} label="🚗" />
            )}
          </>
        </MapaBase>
        <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur rounded-2xl p-3 shadow-lg flex items-center gap-3">
          <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[appointment.status]}`}>
            {APPOINTMENT_STATUS_LABELS[appointment.status]}
          </span>
          <span className="text-[10px] font-bold text-slate-600 flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 shrink-0" />
            {appointment.location_type === 'home_visit'
              ? appointment.address || 'Domicilio del cliente'
              : appointment.branch_name || 'Sucursal'}
          </span>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-4 pb-8">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
          </div>
        )}

        {/* Progress */}
        {!isCancelled && (
          <div className="bg-white rounded-3xl border-2 border-slate-100 p-4">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-3">Avance de tu cita</p>
            <div className="flex flex-col gap-2">
              {STATUS_FLOW.map((status, idx) => {
                if (appointment.location_type === 'clinic' && ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(status)) {
                  return null;
                }
                const done = currentIndex >= idx;
                return (
                  <div key={status} className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300'}`}>
                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3 h-3" />}
                    </div>
                    <span className={`text-[11px] font-bold ${done ? 'text-slate-800' : 'text-slate-400'}`}>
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
          <div className="bg-gradient-to-r from-pawsBlue-600 to-skyCyan-500 text-white rounded-3xl p-4">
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
                  <p className="text-[10px] font-black uppercase text-sky-100 tracking-wider">Tu chofer</p>
                  <p className="font-black text-sm truncate">{appointment.driver_name}</p>
                  <p className="text-[10px] font-bold text-sky-100 truncate">
                    {appointment.driver_vehicle ?? 'Unidad móvil'}{appointment.driver_plate ? ` · ${appointment.driver_plate}` : ''}
                  </p>
                </div>
              </div>
              {appointment.driver_phone && (
                <a
                  href={`tel:${appointment.driver_phone}`}
                  className="w-10 h-10 rounded-2xl bg-white text-pawsBlue-600 flex items-center justify-center shrink-0"
                >
                  <Phone className="w-4 h-4" />
                </a>
              )}
            </div>
            {appointment.tracking_updated_at && (
              <p className="text-[9px] font-bold text-sky-100 mt-2 flex items-center gap-1">
                <Navigation className="w-3 h-3" /> GPS actualizado: {api.formatDateTime(appointment.tracking_updated_at)}
              </p>
            )}
          </div>
        )}

        {/* Details */}
        <div className="bg-white rounded-3xl border-2 border-slate-100 p-4 flex flex-col gap-2.5">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Detalle de la cita</p>
          <div className="flex items-center gap-3">
            {appointment.pet_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={appointment.pet_photo} alt={appointment.pet_name ?? ''} className="w-11 h-11 rounded-2xl object-cover" />
            ) : (
              <div className="w-11 h-11 rounded-2xl bg-pawsBlue-50 flex items-center justify-center">
                <Dog className="w-5 h-5 text-pawsBlue-500" />
              </div>
            )}
            <div>
              <p className="font-black text-xs text-slate-900">{appointment.pet_name}</p>
              <p className="text-[10px] font-bold text-slate-500">{appointment.service_summary}</p>
            </div>
          </div>
          <div className="text-[11px] font-bold text-slate-600 flex flex-col gap-1.5 pt-2 border-t border-slate-100">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {api.formatDateLong(appointment.scheduled_date)} · {api.formatTime(appointment.scheduled_start_time)} - {api.formatTime(appointment.scheduled_end_time)}
            </span>
            <span className="flex items-center gap-1.5">
              {appointment.location_type === 'home_visit' ? (
                <><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {appointment.address || 'Domicilio registrado'}</>
              ) : (
                <><Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {appointment.branch_name} — {appointment.branch_address}</>
              )}
            </span>
            {appointment.assigned_vet_name && (
              <span className="flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-slate-400" /> {appointment.assigned_vet_name}
              </span>
            )}
            <span className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span>Total estimado</span>
              <span className="font-black text-slate-900 text-sm">{api.formatMoney(appointment.estimated_cost)}</span>
            </span>
          </div>
          {appointment.notes && (
            <p className="text-[10px] font-semibold text-slate-500 bg-slate-50 rounded-xl p-2.5">
              Notas: {appointment.notes}
            </p>
          )}
          {appointment.cancelled_reason && isCancelled && (
            <p className="text-[10px] font-semibold text-rose-600 bg-rose-50 rounded-xl p-2.5">
              Motivo de cancelación: {appointment.cancelled_reason}
            </p>
          )}
        </div>

        {/* Actions */}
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
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-3xl p-4 text-center">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
            <p className="font-black text-sm text-emerald-800 mt-2">Cita completada</p>
            <p className="text-[11px] font-semibold text-emerald-700">
              Revisa el historial clínico y recetas de tu mascota en el inicio.
            </p>
          </div>
        )}
      </div>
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

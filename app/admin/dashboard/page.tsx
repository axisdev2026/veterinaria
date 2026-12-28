'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
} from '@/lib/operations/types';
import {
  Calendar,
  Clock,
  DollarSign,
  Dog,
  Loader2,
  MapPin,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Stethoscope,
  Navigation,
  Building2,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { feed, feedLoading, feedError, refreshFeed, setStatus, profile } = useOperations();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const pending = useMemo(() => feed.filter((a) => a.status === 'pending'), [feed]);
  const active = useMemo(
    () => feed.filter((a) => ACTIVE_STATUSES.includes(a.status) && a.status !== 'pending'),
    [feed]
  );
  const completed = useMemo(() => feed.filter((a) => a.status === 'completed'), [feed]);
  const revenue = useMemo(
    () => completed.reduce((sum, a) => sum + Number(a.final_cost ?? a.estimated_cost ?? 0), 0),
    [completed]
  );
  const homeVisits = useMemo(() => active.filter((a) => a.location_type === 'home_visit'), [active]);

  const handleConfirm = async (id: string) => {
    setBusyId(id);
    setActionError(null);
    try {
      await setStatus(id, 'confirmed', 'Cita confirmada por la clínica');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo confirmar la cita.');
    } finally {
      setBusyId(null);
    }
  };

  if (feedLoading && feed.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-pawsBlue-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando operación...</p>
      </div>
    );
  }

  const stats = [
    { label: 'Solicitudes pendientes', value: pending.length, icon: Clock, color: 'bg-amber-500' },
    { label: 'Citas activas', value: active.length, icon: Calendar, color: 'bg-pawsBlue-500' },
    { label: 'Visitas a domicilio', value: homeVisits.length, icon: MapPin, color: 'bg-indigo-500' },
    { label: 'Completadas', value: completed.length, icon: CheckCircle2, color: 'bg-emerald-500' },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Operación en tiempo real</p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Hola, {profile?.full_name?.split(' ')[0] ?? 'equipo'} 👋
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Todo lo que ves aquí viene directo de Supabase y se actualiza en vivo.
          </p>
        </div>
        <Button3D
          variant="outline"
          size="sm"
          onClick={() => void refreshFeed()}
          icon={<RefreshCw className="w-4 h-4" />}
        >
          Actualizar
        </Button3D>
      </div>

      {(feedError || actionError) && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {actionError || feedError}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card3D key={stat.label} interactive={false} className="bg-white border-2 border-slate-100 p-4">
              <div className={`w-9 h-9 rounded-xl ${stat.color} text-white flex items-center justify-center`}>
                <Icon className="w-4.5 h-4.5" />
              </div>
              <p className="text-2xl font-black text-slate-900 mt-3">{stat.value}</p>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">{stat.label}</p>
            </Card3D>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pending requests */}
        <Card3D interactive={false} className="lg:col-span-2 bg-white border-2 border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" /> Solicitudes pendientes
            </h2>
            <Link href="/admin/appointments" className="text-[10px] font-black text-pawsBlue-600 flex items-center gap-1">
              Ver agenda <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {pending.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
              <p className="text-xs font-bold text-slate-500 mt-2">Sin solicitudes pendientes.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {pending.map((appt) => (
                <div key={appt.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/60">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <PetImage src={appt.pet_photo} alt={appt.pet_name ?? 'Mascota'} className="w-11 h-11 rounded-2xl" />
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">
                        {appt.pet_name} · {appt.service_summary}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500 truncate">
                        {appt.owner_name} · {api.formatDateLong(appt.scheduled_date)} {api.formatTime(appt.scheduled_start_time)} · {appt.location_type === 'home_visit' ? 'Domicilio' : appt.branch_name}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button3D
                      variant="green"
                      size="sm"
                      disabled={busyId === appt.id}
                      onClick={() => handleConfirm(appt.id)}
                    >
                      {busyId === appt.id ? '...' : 'Confirmar'}
                    </Button3D>
                    <Link href={`/admin/appointments`}>
                      <Button3D variant="outline" size="sm">Gestionar</Button3D>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card3D>

        {/* Side panel */}
        <div className="flex flex-col gap-4">
          <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Ingresos por citas completadas</p>
            <p className="text-3xl font-black mt-1">{api.formatMoney(revenue)}</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">{completed.length} citas completadas</p>
            <Link href="/admin/finances" className="inline-block mt-4">
              <Button3D variant="outline" size="sm" icon={<DollarSign className="w-4 h-4" />}>Ver finanzas</Button3D>
            </Link>
          </Card3D>

          <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-3">
              <Navigation className="w-4 h-4 text-pawsBlue-500" /> Flotilla en ruta
            </h2>
            {homeVisits.filter((a) => a.driver_name).length === 0 ? (
              <p className="text-[11px] font-semibold text-slate-500">No hay choferes en ruta ahora.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {homeVisits
                  .filter((a) => a.driver_name)
                  .slice(0, 4)
                  .map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-2xl p-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-black text-slate-800 truncate">{a.driver_name}</p>
                        <p className="text-[10px] font-bold text-slate-500 truncate">{a.pet_name} · {a.driver_lat && a.driver_lng ? 'GPS activo' : 'Sin GPS'}</p>
                      </div>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[a.status]}`}>
                        {APPOINTMENT_STATUS_LABELS[a.status]}
                      </span>
                    </div>
                  ))}
              </div>
            )}
            <Link href="/admin/tracking" className="inline-block mt-4">
              <Button3D variant="outline" size="sm" icon={<MapPin className="w-4 h-4" />}>Abrir mapa</Button3D>
            </Link>
          </Card3D>
        </div>
      </div>

      {/* Active appointments */}
      <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
        <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
          <Stethoscope className="w-4 h-4 text-pawsBlue-500" /> Citas en operación
        </h2>
        {active.length === 0 ? (
          <p className="text-xs font-bold text-slate-500 text-center py-6">No hay citas activas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <th className="py-2 pr-3">Mascota / Cliente</th>
                  <th className="py-2 pr-3">Servicio</th>
                  <th className="py-2 pr-3">Fecha</th>
                  <th className="py-2 pr-3">Modalidad</th>
                  <th className="py-2 pr-3">Estado</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {active.map((a) => (
                  <tr key={a.id} className="border-b border-slate-50 text-xs">
                    <td className="py-3 pr-3">
                      <p className="font-black text-slate-900">{a.pet_name}</p>
                      <p className="text-[10px] font-bold text-slate-500">{a.owner_name}</p>
                    </td>
                    <td className="py-3 pr-3 font-bold text-slate-600 text-[11px]">{a.service_summary}</td>
                    <td className="py-3 pr-3 font-bold text-slate-600 text-[11px] whitespace-nowrap">
                      {api.formatDateLong(a.scheduled_date)} · {api.formatTime(a.scheduled_start_time)}
                    </td>
                    <td className="py-3 pr-3 text-[11px] font-bold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        {a.location_type === 'home_visit' ? <MapPin className="w-3 h-3" /> : <Building2 className="w-3 h-3" />}
                        {a.location_type === 'home_visit' ? 'Domicilio' : 'Sucursal'}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`inline-block text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[a.status]}`}>
                        {APPOINTMENT_STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Link href={`/admin/pets?petId=${a.pet_id}`} className="text-[10px] font-black text-pawsBlue-600">
                        Expediente
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card3D>
    </div>
  );
}

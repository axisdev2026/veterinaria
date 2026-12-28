'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  ACTIVE_STATUSES,
  type AppointmentStatus,
  type FeedAppointment,
} from '@/lib/operations/types';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Dog,
  Loader2,
  MapPin,
  Phone,
  Search,
  User,
  Car,
  Stethoscope,
  AlertCircle,
  RefreshCw,
  XCircle,
  PlayCircle,
  Building2,
  ExternalLink,
  FileText,
  Navigation,
} from 'lucide-react';

type FilterKey = 'all' | 'pending' | 'active' | 'completed' | 'cancelled';

function statusActions(appt: FeedAppointment): { label: string; status: AppointmentStatus; variant: 'green' | 'blue' | 'purple' | 'rose' | 'amber' }[] {
  const actions: { label: string; status: AppointmentStatus; variant: 'green' | 'blue' | 'purple' | 'rose' | 'amber' }[] = [];
  if (appt.status === 'pending') {
    actions.push({ label: 'Confirmar', status: 'confirmed', variant: 'green' });
  }
  if (appt.status === 'confirmed') {
    if (appt.location_type === 'clinic') {
      actions.push({ label: 'Iniciar consulta', status: 'in_progress', variant: 'purple' });
    }
  }
  if (appt.status === 'arrived_at_clinic') {
    actions.push({ label: 'Iniciar consulta', status: 'in_progress', variant: 'purple' });
  }
  if (appt.status === 'in_progress') {
    actions.push({ label: 'Completar cita', status: 'completed', variant: 'green' });
  }
  if (!['completed', 'cancelled'].includes(appt.status)) {
    actions.push({ label: 'Cancelar', status: 'cancelled', variant: 'rose' });
  }
  return actions;
}

export default function AdminAppointmentsPage() {
  const {
    feed,
    feedLoading,
    feedError,
    refreshFeed,
    staff,
    setStatus,
    assignDriver,
    assignStaff,
  } = useOperations();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const vets = useMemo(() => staff.filter((s) => ['vet', 'admin', 'manager'].includes(s.role)), [staff]);
  const drivers = useMemo(() => staff.filter((s) => s.role === 'driver'), [staff]);

  const filtered = useMemo(() => {
    return feed.filter((a) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'pending'
          ? a.status === 'pending'
          : filter === 'active'
          ? ACTIVE_STATUSES.includes(a.status)
          : a.status === filter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        (a.pet_name ?? '').toLowerCase().includes(q) ||
        (a.owner_name ?? '').toLowerCase().includes(q) ||
        (a.service_summary ?? '').toLowerCase().includes(q) ||
        (a.driver_name ?? '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [feed, filter, search]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusyKey(key);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleStatus = (appt: FeedAppointment, status: AppointmentStatus) => {
    let note: string | null = null;
    if (status === 'cancelled') {
      const reason = window.prompt('Motivo de cancelación:', 'Cancelada por la clínica');
      if (reason === null) return;
      note = reason.trim() || null;
    }
    void run(`${appt.id}-status-${status}`, () => setStatus(appt.id, status, note));
  };

  const counts = useMemo(
    () => ({
      all: feed.length,
      pending: feed.filter((a) => a.status === 'pending').length,
      active: feed.filter((a) => ACTIVE_STATUSES.includes(a.status)).length,
      completed: feed.filter((a) => a.status === 'completed').length,
      cancelled: feed.filter((a) => a.status === 'cancelled').length,
    }),
    [feed]
  );

  const tabs: { key: FilterKey; label: string }[] = [
    { key: 'all', label: 'Todas' },
    { key: 'pending', label: 'Pendientes' },
    { key: 'active', label: 'Activas' },
    { key: 'completed', label: 'Completadas' },
    { key: 'cancelled', label: 'Canceladas' },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Agenda real</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Agenda de Citas</h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            Confirma, asigna veterinario y chofer, y da seguimiento a cada cita.
          </p>
        </div>
        <Button3D variant="outline" size="sm" onClick={() => void refreshFeed()} icon={<RefreshCw className="w-4 h-4" />}>
          Actualizar
        </Button3D>
      </div>

      {(error || feedError) && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error || feedError}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1 flex-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-[11px] font-black border-2 transition ${
                filter === tab.key
                  ? 'bg-pawsBlue-500 text-white border-pawsBlue-500'
                  : 'bg-white text-slate-600 border-slate-100 hover:border-slate-200'
              }`}
            >
              {tab.label} ({counts[tab.key]})
            </button>
          ))}
        </div>
        <div className="lg:w-72">
          <Input3D
            icon={<Search className="w-4 h-4 text-slate-400" />}
            placeholder="Buscar mascota, cliente, servicio..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {feedLoading && feed.length === 0 ? (
        <div className="flex items-center justify-center py-20 gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-xs font-black uppercase">Cargando citas...</span>
        </div>
      ) : filtered.length === 0 ? (
        <Card3D interactive={false} className="bg-white border-2 border-dashed border-slate-200 text-center py-14">
          <Calendar className="w-10 h-10 mx-auto text-slate-300" />
          <p className="font-black text-sm text-slate-700 mt-3">No hay citas en esta vista</p>
          <p className="text-[11px] font-semibold text-slate-500 mt-1">
            Las citas que creen los clientes aparecerán aquí automáticamente.
          </p>
        </Card3D>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((appt) => {
            const actions = statusActions(appt);
            const isBusy = busyKey?.startsWith(appt.id);
            return (
              <Card3D key={appt.id} interactive={false} className="bg-white border-2 border-slate-100 p-4 md:p-5">
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Main info */}
                  <div className="flex-1 min-w-0 flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <PetImage
                        src={appt.pet_photo}
                        alt={appt.pet_name ?? 'Mascota'}
                        className="w-14 h-14 rounded-2xl"
                        iconClassName="w-6 h-6 text-pawsBlue-500"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-black text-base text-slate-900">{appt.pet_name}</p>
                          <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${APPOINTMENT_STATUS_COLORS[appt.status]}`}>
                            {APPOINTMENT_STATUS_LABELS[appt.status]}
                          </span>
                          <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {appt.location_type === 'home_visit' ? 'Domicilio' : 'Sucursal'}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-600 mt-0.5">{appt.service_summary}</p>
                        <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
                          {appt.species ? `${appt.species} · ` : ''}{appt.breed ?? 'Sin raza'}
                          {appt.pet_weight ? ` · ${appt.pet_weight} kg` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-bold text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {appt.owner_name}
                      </span>
                      {appt.owner_phone && (
                        <a href={`tel:${appt.owner_phone}`} className="flex items-center gap-1.5 text-pawsBlue-600">
                          <Phone className="w-3.5 h-3.5 shrink-0" /> {appt.owner_phone}
                        </a>
                      )}
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {api.formatDateLong(appt.scheduled_date)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {api.formatTime(appt.scheduled_start_time)} - {api.formatTime(appt.scheduled_end_time)}
                      </span>
                      <span className="flex items-start gap-1.5 sm:col-span-2">
                        {appt.location_type === 'home_visit' ? (
                          <><MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> {appt.address || 'Domicilio no especificado'}</>
                        ) : (
                          <><Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> {appt.branch_name} — {appt.branch_address}</>
                        )}
                      </span>
                    </div>

                    {appt.notes && (
                      <p className="text-[10px] font-semibold text-slate-500 bg-slate-50 rounded-xl p-2.5">
                        Notas: {appt.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Link href={`/admin/pets?petId=${appt.pet_id}`}>
                        <Button3D variant="outline" size="sm" icon={<FileText className="w-3.5 h-3.5" />}>Expediente</Button3D>
                      </Link>
                      <Link href={`/admin/tracking?appointmentId=${appt.id}`}>
                        <Button3D variant="outline" size="sm" icon={<Navigation className="w-3.5 h-3.5" />}>Ver rastreo</Button3D>
                      </Link>
                      <span className="inline-flex items-center gap-1 text-xs font-black text-slate-800 bg-slate-50 rounded-xl px-3">
                        {api.formatMoney(appt.estimated_cost)}
                      </span>
                    </div>
                  </div>

                  {/* Assignment + actions */}
                  <div className="lg:w-72 shrink-0 flex flex-col gap-2.5 bg-slate-50/70 rounded-2xl p-3 border border-slate-100">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                        <Stethoscope className="w-3 h-3" /> Veterinario asignado
                      </label>
                      <select
                        value={appt.assigned_staff_id ?? ''}
                        disabled={isBusy}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          void run(`${appt.id}-vet`, () => assignStaff(appt.id, e.target.value));
                        }}
                        className="w-full text-[11px] font-bold bg-white border border-slate-200 rounded-xl p-2 text-slate-800"
                      >
                        <option value="">Sin asignar</option>
                        {vets.map((v) => (
                          <option key={v.id} value={v.id}>{v.full_name} ({api.roleLabel(v.role)})</option>
                        ))}
                      </select>
                      {appt.assigned_vet_name && (
                        <p className="text-[10px] font-bold text-emerald-600 mt-1">Actual: {appt.assigned_vet_name}</p>
                      )}
                    </div>

                    <div>
                      <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
                        <Car className="w-3 h-3" /> Chofer asignado
                      </label>
                      <select
                        value={appt.assigned_driver_id ?? ''}
                        disabled={isBusy || appt.location_type !== 'home_visit'}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          void run(`${appt.id}-driver`, () => assignDriver(appt.id, e.target.value));
                        }}
                        className="w-full text-[11px] font-bold bg-white border border-slate-200 rounded-xl p-2 text-slate-800 disabled:opacity-50"
                      >
                        <option value="">Sin asignar</option>
                        {drivers.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.full_name}{d.vehicle_model ? ` · ${d.vehicle_model}` : ''}
                          </option>
                        ))}
                      </select>
                      {drivers.length === 0 && (
                        <p className="text-[9px] font-bold text-amber-600 mt-1">
                          No hay usuarios con rol chofer. Crea uno en Supabase Auth y asígnale rol driver.
                        </p>
                      )}
                      {appt.assigned_driver_id && appt.location_type !== 'home_visit' && (
                        <p className="text-[9px] font-bold text-slate-400 mt-1">Solo aplica a visitas a domicilio.</p>
                      )}
                      {appt.driver_name && (
                        <p className="text-[10px] font-bold text-emerald-600 mt-1">
                          Actual: {appt.driver_name}{appt.driver_lat && appt.driver_lng ? ' · GPS activo' : ' · sin GPS'}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {actions.map((action) => (
                        <Button3D
                          key={action.status}
                          variant={action.variant}
                          size="sm"
                          disabled={isBusy}
                          onClick={() => handleStatus(appt, action.status)}
                          icon={
                            action.status === 'confirmed' ? <CheckCircle2 className="w-3.5 h-3.5" /> :
                            action.status === 'in_progress' ? <PlayCircle className="w-3.5 h-3.5" /> :
                            action.status === 'cancelled' ? <XCircle className="w-3.5 h-3.5" /> :
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          }
                        >
                          {action.label}
                        </Button3D>
                      ))}
                      {appt.status === 'driver_assigned' && (
                        <p className="text-[10px] font-bold text-indigo-600 w-full">
                          Esperando que el chofer inicie el traslado.
                        </p>
                      )}
                      {appt.status === 'completed' && (
                        <Link href={`/admin/pets?petId=${appt.pet_id}`} className="w-full">
                          <Button3D variant="outline" size="sm" fullWidth icon={<ExternalLink className="w-3.5 h-3.5" />}>
                            Registrar consulta
                          </Button3D>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </Card3D>
            );
          })}
        </div>
      )}
    </div>
  );
}

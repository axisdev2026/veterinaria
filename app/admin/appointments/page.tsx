'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import { PetImage } from '@/components/ui/PetImage';
import { useOperations } from '@/lib/operations/OperationsContext';
import { isGpsStale } from '@/lib/operations/route';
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
  CalendarClock,
  X,
  UserCheck,
} from 'lucide-react';

type FilterKey = 'all' | 'pending' | 'active' | 'completed' | 'cancelled';

function apptDurationMinutes(appt: FeedAppointment): number {
  const [sh, sm] = appt.scheduled_start_time.split(':').map(Number);
  const [eh, em] = appt.scheduled_end_time.split(':').map(Number);
  return Math.max(15, eh * 60 + em - (sh * 60 + sm));
}

const RESCHEDULABLE_STATUSES: AppointmentStatus[] = ['pending', 'confirmed', 'driver_assigned'];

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
    branches,
    staff,
    setStatus,
    assignDriver,
    assignStaff,
    reschedule,
  } = useOperations();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Agenda diaria y disponibilidad real
  const [agendaDate, setAgendaDate] = useState(api.todayLocalISO());
  const [agendaBranchId, setAgendaBranchId] = useState('');
  const [agendaStaffId, setAgendaStaffId] = useState('');
  const [agendaSlots, setAgendaSlots] = useState<string[]>([]);
  const [agendaSlotsLoading, setAgendaSlotsLoading] = useState(false);
  const [agendaSlotsError, setAgendaSlotsError] = useState<string | null>(null);

  // Reprogramación
  const [rescheduleAppt, setRescheduleAppt] = useState<FeedAppointment | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState<string[]>([]);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleSaving, setRescheduleSaving] = useState(false);
  const [rescheduleVersion, setRescheduleVersion] = useState(0);

  const vets = useMemo(() => staff.filter((s) => ['vet', 'admin', 'manager', 'groomer'].includes(s.role)), [staff]);
  const drivers = useMemo(() => staff.filter((s) => s.role === 'driver'), [staff]);

  useEffect(() => {
    if (!agendaBranchId && branches.length > 0) setAgendaBranchId(branches[0].id);
  }, [branches, agendaBranchId]);

  const agendaAppointments = useMemo(() => {
    return feed
      .filter((a) => {
        if (a.scheduled_date !== agendaDate) return false;
        if (agendaBranchId && a.branch_id !== agendaBranchId) return false;
        if (agendaStaffId && a.assigned_staff_id !== agendaStaffId) return false;
        return true;
      })
      .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time));
  }, [feed, agendaDate, agendaBranchId, agendaStaffId]);

  const agendaStats = useMemo(
    () => ({
      total: agendaAppointments.length,
      pending: agendaAppointments.filter((a) => a.status === 'pending').length,
      confirmed: agendaAppointments.filter((a) => a.status === 'confirmed').length,
      inProgress: agendaAppointments.filter((a) =>
        ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up', 'arrived_at_clinic', 'in_progress'].includes(a.status)
      ).length,
      completed: agendaAppointments.filter((a) => a.status === 'completed').length,
    }),
    [agendaAppointments]
  );

  useEffect(() => {
    if (!agendaBranchId || !agendaDate) {
      setAgendaSlots([]);
      return;
    }
    let active = true;
    setAgendaSlotsLoading(true);
    setAgendaSlotsError(null);
    api
      .fetchAvailableSlots({
        branchId: agendaBranchId,
        date: agendaDate,
        durationMinutes: 30,
        staffId: agendaStaffId || null,
      })
      .then((list) => {
        if (active) setAgendaSlots(list);
      })
      .catch((err) => {
        if (!active) return;
        setAgendaSlots([]);
        setAgendaSlotsError(err instanceof Error ? err.message : 'No se pudo calcular la disponibilidad.');
      })
      .finally(() => {
        if (active) setAgendaSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [agendaBranchId, agendaDate, agendaStaffId, feed]);

  useEffect(() => {
    if (!rescheduleAppt || !rescheduleAppt.branch_id || !rescheduleDate) {
      setRescheduleSlots([]);
      setRescheduleTime('');
      return;
    }
    let active = true;
    setRescheduleLoading(true);
    setRescheduleError(null);
    api
      .fetchAvailableSlots({
        branchId: rescheduleAppt.branch_id,
        date: rescheduleDate,
        durationMinutes: apptDurationMinutes(rescheduleAppt),
        staffId: rescheduleAppt.assigned_staff_id,
        locationType: rescheduleAppt.location_type,
        excludeAppointmentId: rescheduleAppt.id,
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
  }, [rescheduleAppt, rescheduleDate, rescheduleVersion]);

  const openReschedule = (appt: FeedAppointment) => {
    setRescheduleAppt(appt);
    setRescheduleDate(appt.scheduled_date);
    setRescheduleTime('');
    setRescheduleError(null);
    setRescheduleVersion((v) => v + 1);
  };

  const closeReschedule = () => {
    if (rescheduleSaving) return;
    setRescheduleAppt(null);
    setRescheduleDate('');
    setRescheduleTime('');
    setRescheduleSlots([]);
    setRescheduleError(null);
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleAppt || !rescheduleDate || !rescheduleTime) return;
    setRescheduleSaving(true);
    setRescheduleError(null);
    try {
      await reschedule(rescheduleAppt.id, rescheduleDate, rescheduleTime);
      setRescheduleAppt(null);
      setRescheduleDate('');
      setRescheduleTime('');
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'No se pudo reprogramar la cita.');
      setRescheduleVersion((v) => v + 1);
    } finally {
      setRescheduleSaving(false);
    }
  };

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

      {/* Agenda diaria + disponibilidad real */}
      <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 p-4 md:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-pawsBlue-500" /> Agenda diaria y disponibilidad
            </h2>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              Consulta las citas del día por sucursal y profesional, y los horarios realmente libres.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full lg:w-auto">
            <input
              type="date"
              value={agendaDate}
              onChange={(e) => setAgendaDate(e.target.value)}
              className="rounded-xl border-2 border-slate-100 bg-white px-3 py-2 text-[11px] font-black text-slate-800 outline-none focus:border-pawsBlue-400"
            />
            <select
              value={agendaBranchId}
              onChange={(e) => setAgendaBranchId(e.target.value)}
              className="rounded-xl border-2 border-slate-100 bg-white px-3 py-2 text-[11px] font-bold text-slate-800 outline-none focus:border-pawsBlue-400"
            >
              <option value="">Todas las sucursales</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select
              value={agendaStaffId}
              onChange={(e) => setAgendaStaffId(e.target.value)}
              className="rounded-xl border-2 border-slate-100 bg-white px-3 py-2 text-[11px] font-bold text-slate-800 outline-none focus:border-pawsBlue-400"
            >
              <option value="">Todo el personal</option>
              {vets.map((v) => (
                <option key={v.id} value={v.id}>{v.full_name}</option>
              ))}
            </select>
          </div>
        </div>

        {branches.length === 0 ? (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-3 text-[11px] font-bold">
            Primero crea una sucursal en “Sucursales & Personal” para configurar horarios y agenda.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                Total: {agendaStats.total}
              </span>
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                Pendientes: {agendaStats.pending}
              </span>
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Confirmadas: {agendaStats.confirmed}
              </span>
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                En proceso: {agendaStats.inProgress}
              </span>
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Completadas: {agendaStats.completed}
              </span>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
              <div className="xl:col-span-3 flex flex-col gap-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Citas del día ({agendaAppointments.length})
                </p>
                {agendaAppointments.length === 0 ? (
                  <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center">
                    <p className="text-[11px] font-black text-slate-600">No hay citas para esta fecha y filtros</p>
                    <p className="text-[10px] font-semibold text-slate-400 mt-1">Cambia la fecha o la sucursal para ver otros días.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[320px] overflow-y-auto pr-1">
                    {agendaAppointments.map((appt) => (
                      <div
                        key={appt.id}
                        className="flex items-start gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/60"
                      >
                        <div className="w-14 shrink-0 text-center pt-0.5">
                          <p className="text-xs font-black text-slate-900">{api.formatTime(appt.scheduled_start_time)}</p>
                          <p className="text-[9px] font-bold text-slate-400">{api.formatTime(appt.scheduled_end_time)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[11px] font-black text-slate-900">{appt.pet_name ?? 'Mascota'}</p>
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[appt.status]}`}>
                              {APPOINTMENT_STATUS_LABELS[appt.status]}
                            </span>
                          </div>
                          <p className="text-[10px] font-bold text-slate-500 truncate">
                            {appt.owner_name} · {appt.service_summary ?? 'Servicio'}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400 truncate mt-0.5">
                            {appt.assigned_vet_name ? `${appt.assigned_vet_name} · ` : ''}
                            {appt.location_type === 'home_visit' ? 'Domicilio' : appt.branch_name}
                          </p>
                        </div>
                        {RESCHEDULABLE_STATUSES.includes(appt.status) && (
                          <button
                            type="button"
                            onClick={() => openReschedule(appt)}
                            className="shrink-0 text-[10px] font-black text-pawsBlue-600 bg-pawsBlue-50 hover:bg-pawsBlue-100 rounded-xl px-2.5 py-1.5 flex items-center gap-1"
                          >
                            <CalendarClock className="w-3 h-3" /> Reprogramar
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="xl:col-span-2 bg-emerald-50/50 border border-emerald-100 rounded-2xl p-3.5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Horarios libres (30 min)
                  </p>
                  {!agendaSlotsLoading && !agendaSlotsError && (
                    <span className="text-[9px] font-black text-emerald-700 bg-white border border-emerald-200 rounded-full px-2 py-0.5">
                      {agendaSlots.length} disponibles
                    </span>
                  )}
                </div>
                {agendaSlotsLoading ? (
                  <div className="flex items-center gap-2 text-slate-400 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-[10px] font-black uppercase">Calculando disponibilidad...</span>
                  </div>
                ) : agendaSlotsError ? (
                  <p className="text-[10px] font-bold text-rose-600">{agendaSlotsError}</p>
                ) : !agendaBranchId ? (
                  <p className="text-[10px] font-semibold text-slate-500">
                    Selecciona una sucursal para ver sus horarios disponibles.
                  </p>
                ) : agendaSlots.length === 0 ? (
                  <p className="text-[10px] font-bold text-amber-700">
                    Sin horarios libres ese día para la sucursal/profesional seleccionado.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-[220px] overflow-y-auto">
                    {agendaSlots.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-black text-emerald-800 bg-white border border-emerald-200 rounded-lg px-2 py-1"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[9px] font-semibold text-slate-500 mt-3">
                  La disponibilidad respeta horario de la sucursal, citas activas, bloqueos y horarios del personal.
                </p>
              </div>
            </div>
          </>
        )}
      </Card3D>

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
                      {RESCHEDULABLE_STATUSES.includes(appt.status) && (
                        <Button3D
                          variant="outline"
                          size="sm"
                          onClick={() => openReschedule(appt)}
                          icon={<CalendarClock className="w-3.5 h-3.5" />}
                        >
                          Reprogramar
                        </Button3D>
                      )}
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
                        {drivers.map((d) => {
                          const onlineNow =
                            Boolean(d.is_online) &&
                            !isGpsStale(d.driver_status_updated_at, 60000);
                          return (
                            <option key={d.id} value={d.id}>
                              {onlineNow ? '🟢 ' : '⚪ '}
                              {d.full_name}
                              {d.vehicle_model ? ` · ${d.vehicle_model}` : ''}
                              {d.active_trip_count ? ` · ${d.active_trip_count} traslado(s)` : ''}
                            </option>
                          );
                        })}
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
                          Actual: {appt.driver_name}
                          {appt.driver_accepted_at
                            ? ' · aceptó el traslado'
                            : appt.status === 'driver_assigned'
                            ? ' · esperando aceptación'
                            : ''}
                          {appt.driver_lat && appt.driver_lng ? ' · GPS activo' : ' · sin GPS'}
                        </p>
                      )}
                      {drivers.length > 0 &&
                        drivers.every(
                          (d) =>
                            !d.is_online || isGpsStale(d.driver_status_updated_at, 60000)
                        ) &&
                        appt.location_type === 'home_visit' && (
                        <p className="text-[9px] font-bold text-amber-600 mt-1">
                          Ningún chofer está en línea ahora mismo; el aviso le llegará al conectarse.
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
                          {appt.driver_accepted_at
                            ? 'El chofer aceptó el traslado; esperando que lo inicie.'
                            : 'Esperando que el chofer acepte e inicie el traslado.'}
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

      {/* Modal de reprogramación */}
      {rescheduleAppt && (
        <div className="fixed inset-0 z-[120] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border-2 border-pawsBlue-100 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-5">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Reprogramar cita</p>
                <h3 className="text-base font-black text-slate-900">
                  {rescheduleAppt.pet_name ?? 'Mascota'} · {rescheduleAppt.owner_name}
                </h3>
                <p className="text-[10px] font-bold text-slate-500 mt-0.5">
                  Actual: {api.formatDateLong(rescheduleAppt.scheduled_date)} ·{' '}
                  {api.formatTime(rescheduleAppt.scheduled_start_time)} - {api.formatTime(rescheduleAppt.scheduled_end_time)}
                </p>
                <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                  {rescheduleAppt.branch_name ?? 'Sucursal'}
                  {rescheduleAppt.assigned_vet_name ? ` · ${rescheduleAppt.assigned_vet_name}` : ' · Sin profesional asignado'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeReschedule}
                disabled={rescheduleSaving}
                className="w-8 h-8 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {rescheduleError && (
              <div className="mb-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {rescheduleError}
              </div>
            )}

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1.5">
                  <Calendar className="w-3.5 h-3.5" /> Nueva fecha
                </label>
                <input
                  type="date"
                  min={api.todayLocalISO()}
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="w-full rounded-2xl border-2 border-slate-100 bg-white p-3 text-xs font-black text-slate-800 outline-none focus:border-pawsBlue-400"
                />
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1.5">
                  <Clock className="w-3.5 h-3.5" /> Horarios disponibles ({apptDurationMinutes(rescheduleAppt)} min)
                </label>
                {rescheduleLoading ? (
                  <div className="flex items-center justify-center gap-2 bg-slate-50 rounded-2xl py-5 text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-[10px] font-black uppercase">Buscando horarios...</span>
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
                        className={`py-2.5 rounded-2xl border-2 text-[11px] font-black transition ${
                          rescheduleTime === t
                            ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                            : 'bg-white border-slate-100 text-slate-700 hover:border-pawsBlue-200'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <Button3D variant="outline" size="sm" fullWidth onClick={closeReschedule} disabled={rescheduleSaving}>
                Cancelar
              </Button3D>
              <Button3D
                variant="blue"
                size="sm"
                fullWidth
                disabled={rescheduleSaving || rescheduleLoading || !rescheduleDate || !rescheduleTime}
                onClick={() => void handleConfirmReschedule()}
                icon={rescheduleSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserCheck className="w-4 h-4" />}
              >
                {rescheduleSaving ? 'Guardando...' : 'Confirmar cambio'}
              </Button3D>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { createClient } from '@/lib/supabase/client';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import MyEarningsCard from '@/components/hr/MyEarningsCard';
import { PetImage } from '@/components/ui/PetImage';
import { Button3D } from '@/components/ui/Button3D';
import {
  APPOINTMENT_STATUS_COLORS,
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatus,
  type FeedAppointment,
} from '@/lib/operations/types';
import {
  Stethoscope,
  Scissors,
  LogOut,
  RefreshCw,
  Calendar,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Phone,
  MapPin,
  Building2,
  Dog,
  ArrowRight,
  PlayCircle,
} from 'lucide-react';

interface NextAction {
  label: string;
  status: AppointmentStatus;
  note: string;
  variant: 'green' | 'blue' | 'purple';
  icon: React.ReactNode;
}

function nextActionFor(appt: FeedAppointment): NextAction | null {
  if (appt.status === 'pending') {
    return {
      label: 'Confirmar cita',
      status: 'confirmed',
      note: 'Cita confirmada por el especialista',
      variant: 'green',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    };
  }
  if (appt.status === 'confirmed') {
    return {
      label: 'Marcar llegada',
      status: 'arrived_at_clinic',
      note: 'Mascota recibida en clínica',
      variant: 'blue',
      icon: <MapPin className="w-3.5 h-3.5" />,
    };
  }
  if (appt.status === 'arrived_at_clinic') {
    return {
      label: 'Iniciar atención',
      status: 'in_progress',
      note: 'Atención iniciada',
      variant: 'blue',
      icon: <PlayCircle className="w-3.5 h-3.5" />,
    };
  }
  if (appt.status === 'in_progress') {
    return {
      label: 'Completar servicio',
      status: 'completed',
      note: 'Servicio completado',
      variant: 'green',
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
    };
  }
  return null;
}

function sortBySchedule(a: FeedAppointment, b: FeedAppointment) {
  return `${a.scheduled_date}T${a.scheduled_start_time}`.localeCompare(
    `${b.scheduled_date}T${b.scheduled_start_time}`
  );
}

export default function StaffDashboardPage() {
  const router = useRouter();
  const { profile, feed, feedLoading, feedError, refreshFeed, setStatus } = useOperations();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [earningsKey, setEarningsKey] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  const today = api.todayLocalISO();
  const isVet = profile?.role === 'vet';

  const myAppointments = useMemo(() => {
    if (!profile) return [];
    return feed.filter((a) => a.assigned_staff_id === profile.id);
  }, [feed, profile]);

  const todayAppointments = useMemo(
    () => myAppointments.filter((a) => a.scheduled_date === today).sort(sortBySchedule),
    [myAppointments, today]
  );

  const upcomingAppointments = useMemo(
    () =>
      myAppointments
        .filter(
          (a) =>
            a.scheduled_date > today &&
            ['pending', 'confirmed', 'driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up', 'arrived_at_clinic', 'in_progress'].includes(a.status)
        )
        .sort(sortBySchedule),
    [myAppointments, today]
  );

  const nextAppointment = useMemo(() => {
    const candidates = myAppointments
      .filter((a) =>
        ['pending', 'confirmed', 'driver_assigned', 'arrived_at_clinic', 'in_progress'].includes(a.status)
      )
      .filter((a) => `${a.scheduled_date}T${a.scheduled_start_time}` >= `${today}T00:00`)
      .sort(sortBySchedule);
    return candidates[0] ?? null;
  }, [myAppointments, today]);

  const monthPrefix = today.slice(0, 7);
  const completedThisMonth = useMemo(
    () =>
      myAppointments.filter(
        (a) => a.status === 'completed' && a.scheduled_date.startsWith(monthPrefix)
      ).length,
    [myAppointments, monthPrefix]
  );

  const pendingToday = todayAppointments.filter((a) =>
    ['pending', 'confirmed', 'arrived_at_clinic', 'in_progress'].includes(a.status)
  ).length;

  const handleAdvance = async (appt: FeedAppointment) => {
    const action = nextActionFor(appt);
    if (!action) return;
    setBusyId(appt.id);
    setFeedback(null);
    try {
      await setStatus(appt.id, action.status, action.note);
      setFeedback({ type: 'success', text: `${appt.pet_name ?? 'Mascota'}: ${action.label} aplicado.` });
      if (action.status === 'completed' || action.status === 'confirmed') {
        setEarningsKey((k) => k + 1);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudo actualizar la cita.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  const renderAppointment = (appt: FeedAppointment, showDate: boolean) => {
    const action = nextActionFor(appt);
    const isHome = appt.location_type === 'home_visit';
    return (
      <div
        key={appt.id}
        className="bg-white border-2 border-slate-100 rounded-3xl p-4 flex flex-col gap-3"
      >
        <div className="flex items-start gap-3">
          <div className="w-14 shrink-0 text-center pt-1">
            <p className="text-xs font-black text-slate-900">{api.formatTime(appt.scheduled_start_time)}</p>
            <p className="text-[9px] font-bold text-slate-400">{api.formatTime(appt.scheduled_end_time)}</p>
            {showDate && (
              <p className="text-[9px] font-black text-pawsBlue-600 mt-1">
                {api.formatDateShort(appt.scheduled_date)}
              </p>
            )}
          </div>
          <PetImage
            src={appt.pet_photo}
            alt={appt.pet_name ?? 'Mascota'}
            className="w-12 h-12 rounded-2xl shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-sm font-black text-slate-900">{appt.pet_name ?? 'Mascota'}</p>
              <span
                className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[appt.status]}`}
              >
                {APPOINTMENT_STATUS_LABELS[appt.status]}
              </span>
            </div>
            <p className="text-[11px] font-bold text-slate-600 mt-0.5">
              {appt.service_summary ?? 'Servicio'}
            </p>
            <p className="text-[10px] font-semibold text-slate-500 mt-0.5">
              Dueño: {appt.owner_name ?? '—'}
              {appt.species ? ` · ${api.speciesLabel(appt.species)}` : ''}
            </p>
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 mt-0.5">
              {isHome ? <MapPin className="w-3 h-3 shrink-0" /> : <Building2 className="w-3 h-3 shrink-0" />}
              <span className="truncate">
                {isHome ? appt.address ?? 'Domicilio del cliente' : appt.branch_name ?? 'Sucursal'}
              </span>
            </p>
            {appt.notes && (
              <p className="text-[10px] font-semibold text-slate-400 mt-1">Notas: {appt.notes}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {appt.owner_phone && (
            <a
              href={`tel:${appt.owner_phone}`}
              className="inline-flex items-center gap-1 text-[10px] font-black text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl px-3 py-2"
            >
              <Phone className="w-3 h-3" /> {appt.owner_phone}
            </a>
          )}
          {action && (
            <Button3D
              variant={action.variant}
              size="sm"
              disabled={busyId === appt.id}
              onClick={() => void handleAdvance(appt)}
              icon={busyId === appt.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : action.icon}
            >
              {busyId === appt.id ? 'Guardando...' : action.label}
            </Button3D>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 font-sans">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 ${
                isVet ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            >
              {isVet ? <Stethoscope className="w-5 h-5" /> : <Scissors className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {isVet ? 'Panel Veterinario' : 'Panel de Estilista'}
              </p>
              <p className="text-sm font-black text-slate-900 truncate">
                {profile?.full_name ?? 'Especialista'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <NotificationCenter variant="admin" panelSide="right" />
            <button
              type="button"
              onClick={() => void refreshFeed()}
              className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
              title="Actualizar"
            >
              <RefreshCw className={`w-4 h-4 ${feedLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 flex flex-col gap-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">
              {api.formatDateLong(today)}
            </p>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">
              Hola, {profile?.full_name?.split(' ')[0] ?? 'especialista'} 👋
            </h1>
            <p className="text-xs md:text-sm font-semibold text-slate-500 mt-1">
              Aquí están tus citas asignadas y tus ingresos del periodo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isVet && (
              <Link href="/admin/pets">
                <Button3D variant="outline" size="sm" icon={<Dog className="w-4 h-4" />}>
                  Expedientes clínicos
                </Button3D>
              </Link>
            )}
            <Link href="/admin/appointments">
              <Button3D variant="outline" size="sm" icon={<Calendar className="w-4 h-4" />}>
                Agenda general
              </Button3D>
            </Link>
          </div>
        </div>

        {(feedback || feedError) && (
          <div
            className={`rounded-2xl p-3 text-xs font-bold flex items-start gap-2 border ${
              feedback?.type === 'success' && !feedError
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feedback?.type === 'success' && !feedError ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            {feedError || feedback?.text}
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border-2 border-slate-100 rounded-3xl p-4">
            <div className="w-9 h-9 rounded-xl bg-pawsBlue-500 text-white flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black mt-3">{todayAppointments.length}</p>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
              Mis citas hoy
            </p>
          </div>
          <div className="bg-white border-2 border-slate-100 rounded-3xl p-4">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black mt-3">{pendingToday}</p>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
              Por atender hoy
            </p>
          </div>
          <div className="bg-white border-2 border-slate-100 rounded-3xl p-4">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <p className="text-2xl font-black mt-3">{completedThisMonth}</p>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
              Completadas del mes
            </p>
          </div>
          <div className="bg-white border-2 border-slate-100 rounded-3xl p-4">
            <div className="w-9 h-9 rounded-xl bg-indigo-500 text-white flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            {nextAppointment ? (
              <>
                <p className="text-sm font-black mt-3 truncate">
                  {api.formatDateShort(nextAppointment.scheduled_date)} ·{' '}
                  {api.formatTime(nextAppointment.scheduled_start_time)}
                </p>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5 truncate">
                  Próxima: {nextAppointment.pet_name ?? 'Mascota'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-black mt-3">Sin pendientes</p>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
                  Próxima cita
                </p>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col gap-5">
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-pawsBlue-500" /> Citas de hoy
                </h2>
                <span className="text-[10px] font-black uppercase text-slate-400">
                  {todayAppointments.length} cita(s)
                </span>
              </div>
              {feedLoading && feed.length === 0 ? (
                <div className="flex items-center justify-center gap-2 py-10 text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-[10px] font-black uppercase">Cargando agenda...</span>
                </div>
              ) : todayAppointments.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center">
                  <Calendar className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-black text-slate-600 mt-2">No tienes citas asignadas hoy</p>
                  <p className="text-[10px] font-semibold text-slate-400 mt-1">
                    Cuando el administrador te asigne una cita, aparecerá aquí en tiempo real.
                  </p>
                </div>
              ) : (
                todayAppointments.map((appt) => renderAppointment(appt, false))
              )}
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-pawsBlue-500" /> Próximas citas
                </h2>
                <span className="text-[10px] font-black uppercase text-slate-400">
                  {upcomingAppointments.length} programada(s)
                </span>
              </div>
              {upcomingAppointments.length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-6 text-center">
                  <p className="text-[11px] font-bold text-slate-500">No hay citas futuras asignadas.</p>
                </div>
              ) : (
                upcomingAppointments.map((appt) => renderAppointment(appt, true))
              )}
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <MyEarningsCard refreshKey={earningsKey} />

            <div className="bg-white border-2 border-slate-100 rounded-3xl p-5">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-2">
                <ArrowRight className="w-4 h-4 text-pawsBlue-500" /> Flujo de atención
              </h3>
              <ol className="text-[10px] font-semibold text-slate-500 flex flex-col gap-1.5 list-decimal pl-4">
                <li>Confirma la cita cuando la veas asignada.</li>
                <li>Marca la llegada de la mascota al recibirla.</li>
                <li>Inicia la atención cuando comiences el servicio.</li>
                <li>Completa el servicio para que cuente en tus ingresos.</li>
              </ol>
              {isVet && (
                <p className="text-[10px] font-semibold text-slate-400 mt-3">
                  Registra consultas, recetas y vacunas desde Expedientes clínicos.
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

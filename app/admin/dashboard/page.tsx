'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
  type AppointmentStatus,
  type CustomerOrder,
  type FeedAppointment,
  type ProductRecord,
  type UrgentRequest,
  type WaitlistEntry,
} from '@/lib/operations/types';
import {
  Calendar,
  Clock,
  DollarSign,
  MapPin,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Stethoscope,
  Navigation,
  Building2,
  Siren,
  ShoppingBag,
  Package,
  BellRing,
  Wallet,
  UserPlus,
  Car,
  Phone,
  ChevronRight,
  ListChecks,
  Loader2,
  X,
} from 'lucide-react';

type ActionVariant = 'green' | 'blue' | 'purple' | 'rose';

interface QuickAction {
  label: string;
  status: AppointmentStatus;
  variant: ActionVariant;
  icon: React.ComponentType<{ className?: string }>;
}

function nextActions(appt: FeedAppointment): QuickAction[] {
  if (appt.status === 'pending') {
    return [{ label: 'Confirmar', status: 'confirmed', variant: 'green', icon: CheckCircle2 }];
  }
  if (appt.status === 'confirmed') {
    if (appt.location_type === 'clinic') {
      return [
        { label: 'Check-in', status: 'arrived_at_clinic', variant: 'blue', icon: Building2 },
        { label: 'Iniciar', status: 'in_progress', variant: 'purple', icon: Stethoscope },
      ];
    }
    return [{ label: 'Iniciar', status: 'in_progress', variant: 'purple', icon: Stethoscope }];
  }
  if (appt.status === 'arrived_at_clinic') {
    return [{ label: 'Iniciar consulta', status: 'in_progress', variant: 'purple', icon: Stethoscope }];
  }
  if (appt.status === 'in_progress') {
    return [{ label: 'Completar', status: 'completed', variant: 'green', icon: CheckCircle2 }];
  }
  return [];
}

export default function AdminDashboardPage() {
  const {
    feed,
    feedLoading,
    feedError,
    refreshFeed,
    setStatus,
    assignDriver,
    branches,
    staff,
    profile,
  } = useOperations();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [urgent, setUrgent] = useState<UrgentRequest[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [extrasLoading, setExtrasLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [branchFilter, setBranchFilter] = useState('');
  const [driverPickerFor, setDriverPickerFor] = useState<FeedAppointment | null>(null);

  const today = api.todayLocalISO();

  const loadExtras = useCallback(async () => {
    const [ordersRes, urgentRes, waitlistRes, productsRes] = await Promise.allSettled([
      api.fetchAllOrders(),
      api.fetchAllUrgentRequests(),
      api.fetchAllWaitlistEntries(),
      api.fetchProducts(),
    ]);
    if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value);
    if (urgentRes.status === 'fulfilled') setUrgent(urgentRes.value);
    if (waitlistRes.status === 'fulfilled') setWaitlist(waitlistRes.value);
    if (productsRes.status === 'fulfilled') setProducts(productsRes.value);
    setExtrasLoading(false);
  }, []);

  useEffect(() => {
    void loadExtras();
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void loadExtras();
    }, 20000);
    return () => clearInterval(interval);
  }, [loadExtras]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([refreshFeed(), loadExtras()]);
    } finally {
      setRefreshing(false);
    }
  };

  const handleStatus = async (appt: FeedAppointment, status: AppointmentStatus) => {
    setBusyId(appt.id);
    setActionError(null);
    try {
      await setStatus(appt.id, status, `Actualizado desde recepción · ${appt.pet_name ?? 'Mascota'}`);
      await loadExtras();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo actualizar la cita.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignDriver = async (appt: FeedAppointment, driverId: string) => {
    setBusyId(appt.id);
    setActionError(null);
    try {
      await assignDriver(appt.id, driverId);
      setDriverPickerFor(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo asignar al chofer.');
    } finally {
      setBusyId(null);
    }
  };

  const pending = useMemo(() => feed.filter((a) => a.status === 'pending'), [feed]);
  const active = useMemo(
    () => feed.filter((a) => ACTIVE_STATUSES.includes(a.status) && a.status !== 'pending'),
    [feed]
  );

  const todayAppointments = useMemo(() => {
    return feed
      .filter((a) => {
        if (a.scheduled_date !== today) return false;
        if (branchFilter && a.branch_id !== branchFilter) return false;
        return true;
      })
      .sort((a, b) => a.scheduled_start_time.localeCompare(b.scheduled_start_time));
  }, [feed, today, branchFilter]);

  const todayPending = todayAppointments.filter((a) => a.status === 'pending');
  const todayInCare = todayAppointments.filter((a) =>
    ['arrived_at_clinic', 'in_progress', 'arrived_at_home', 'picked_up', 'in_transit', 'driver_assigned'].includes(a.status)
  );
  const todayCompleted = todayAppointments.filter((a) => a.status === 'completed');

  const openUrgent = useMemo(
    () => urgent.filter((u) => u.status === 'open' || u.status === 'contacted'),
    [urgent]
  );
  const activeOrders = useMemo(
    () => orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)),
    [orders]
  );
  const waitingList = useMemo(() => waitlist.filter((w) => w.status === 'waiting'), [waitlist]);
  const lowStock = useMemo(() => products.filter((p) => p.stock < 5), [products]);

  const pendingCollections = useMemo(() => {
    const appts = feed.filter(
      (a) =>
        a.status === 'completed' &&
        a.payment_status !== 'paid' &&
        a.payment_status !== 'refunded'
    );
    const ords = orders.filter(
      (o) => o.status !== 'cancelled' && o.payment_status === 'pending'
    );
    const apptTotal = appts.reduce(
      (sum, a) => sum + Number(a.final_cost ?? a.estimated_cost ?? 0),
      0
    );
    const orderTotal = ords.reduce((sum, o) => sum + Number(o.total ?? 0), 0);
    return {
      count: appts.length + ords.length,
      total: apptTotal + orderTotal,
      appointments: appts,
      orders: ords,
    };
  }, [feed, orders]);

  const homeVisitsOnRoute = useMemo(
    () =>
      feed.filter(
        (a) =>
          a.location_type === 'home_visit' &&
          ['driver_assigned', 'in_transit', 'arrived_at_home', 'picked_up'].includes(a.status)
      ),
    [feed]
  );

  const drivers = useMemo(() => staff.filter((s) => s.role === 'driver'), [staff]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);

  const kpis = [
    {
      label: 'Citas hoy',
      value: todayAppointments.length,
      hint: `${todayCompleted.length} completadas`,
      icon: Calendar,
      tone: 'bg-pawsBlue-500',
      href: '/admin/appointments',
    },
    {
      label: 'Por confirmar',
      value: pending.length,
      hint: 'Solicitudes de clientes',
      icon: Clock,
      tone: 'bg-amber-500',
      href: '/admin/appointments',
    },
    {
      label: 'En atención',
      value: todayInCare.length,
      hint: 'En clínica o en ruta',
      icon: Stethoscope,
      tone: 'bg-purple-500',
      href: '/admin/appointments',
    },
    {
      label: 'Urgencias abiertas',
      value: openUrgent.length,
      hint: 'Atención 24h',
      icon: Siren,
      tone: 'bg-rose-500',
      href: '/admin/orders?tab=urgencias',
    },
    {
      label: 'Pedidos activos',
      value: activeOrders.length,
      hint: 'Tienda Vet3D',
      icon: ShoppingBag,
      tone: 'bg-indigo-500',
      href: '/admin/orders',
    },
    {
      label: 'Por cobrar',
      value: api.formatMoney(pendingCollections.total),
      hint: `${pendingCollections.count} pendiente(s)`,
      icon: Wallet,
      tone: 'bg-emerald-600',
      href: '/admin/finances',
    },
  ];

  const attentionItems = [
    {
      label: 'Urgencias sin atender',
      count: openUrgent.length,
      href: '/admin/orders?tab=urgencias',
      tone: 'text-rose-600 bg-rose-50 border-rose-100',
      icon: Siren,
    },
    {
      label: 'Lista de espera',
      count: waitingList.length,
      href: '/admin/orders?tab=waitlist',
      tone: 'text-amber-700 bg-amber-50 border-amber-100',
      icon: ListChecks,
    },
    {
      label: 'Productos con stock bajo',
      count: lowStock.length,
      href: '/admin/inventory',
      tone: 'text-orange-700 bg-orange-50 border-orange-100',
      icon: Package,
    },
    {
      label: 'Citas por confirmar',
      count: pending.length,
      href: '/admin/appointments',
      tone: 'text-blue-700 bg-blue-50 border-blue-100',
      icon: Calendar,
    },
  ];

  if (feedLoading && feed.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-slate-500">
        <Loader2 className="w-7 h-7 animate-spin text-pawsBlue-500" />
        <p className="text-xs font-black uppercase tracking-wider">Cargando operación...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">
            Recepción · {api.formatDateLong(today)}
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Hola, {profile?.full_name?.split(' ')[0] ?? 'equipo'} 👋
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Lo que necesita la clínica hoy: agenda, urgencias, pedidos y cobros en un solo lugar.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-black text-slate-700 outline-none focus:border-pawsBlue-400"
          >
            <option value="">Todas las sucursales</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <Button3D
            variant="outline"
            size="sm"
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            Actualizar
          </Button3D>
        </div>
      </div>

      {(feedError || actionError) && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {actionError || feedError}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="block">
              <Card3D interactive={false} className="bg-white p-4 h-full hover:border-pawsBlue-200">
                <div className={`w-9 h-9 rounded-xl ${kpi.tone} text-white flex items-center justify-center`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <p className="text-2xl font-black text-slate-900 mt-3 leading-none">{kpi.value}</p>
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mt-1.5">
                  {kpi.label}
                </p>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">{kpi.hint}</p>
              </Card3D>
            </Link>
          );
        })}
      </div>

      {/* Accesos rápidos */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        <Link href="/admin/appointments" className="rappi-card p-3.5 flex items-center gap-2.5 hover:border-pawsBlue-200">
          <span className="w-9 h-9 rounded-xl bg-pawsBlue-50 text-pawsBlue-600 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-black text-slate-800">Agenda completa</span>
        </Link>
        <Link href="/admin/reminders" className="rappi-card p-3.5 flex items-center gap-2.5 hover:border-pawsBlue-200">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <BellRing className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-black text-slate-800">Recordatorios</span>
        </Link>
        <Link href="/admin/finances" className="rappi-card p-3.5 flex items-center gap-2.5 hover:border-pawsBlue-200">
          <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-black text-slate-800">Caja y cobros</span>
        </Link>
        <Link href="/admin/inventory" className="rappi-card p-3.5 flex items-center gap-2.5 hover:border-pawsBlue-200">
          <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-black text-slate-800">Inventario</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Agenda de hoy */}
        <Card3D interactive={false} className="xl:col-span-2 bg-white p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Calendar className="w-4.5 h-4.5 text-pawsBlue-500" /> Agenda de hoy
              </h2>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                {todayAppointments.length} cita(s) · {todayPending.length} por confirmar · {todayInCare.length} en atención
              </p>
            </div>
            <Link
              href="/admin/appointments"
              className="text-[11px] font-black text-pawsBlue-600 inline-flex items-center gap-1"
            >
              Ver agenda <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="text-center py-10">
              <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
              <p className="text-xs font-black text-slate-600 mt-2">No hay citas agendadas para hoy.</p>
              <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                Puedes revisar las solicitudes pendientes o la agenda de otros días.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {todayAppointments.map((appt) => {
                const actions = nextActions(appt);
                const branch = appt.branch_id ? branchMap.get(appt.branch_id) : null;
                const busy = busyId === appt.id;
                return (
                  <div
                    key={appt.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 flex flex-col gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-16 shrink-0 text-center">
                        <p className="text-sm font-black text-slate-900 leading-none">
                          {api.formatTime(appt.scheduled_start_time)}
                        </p>
                        <p className="text-[9.5px] font-bold text-slate-400 mt-1">
                          {api.formatTime(appt.scheduled_end_time)}
                        </p>
                      </div>
                      <div className="w-px self-stretch bg-slate-200" />
                      <PetImage
                        src={appt.pet_photo}
                        alt={appt.pet_name ?? 'Mascota'}
                        className="w-11 h-11 rounded-2xl shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-[13px] font-black text-slate-900 truncate">
                            {appt.pet_name} · {appt.owner_name}
                          </p>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[appt.status]}`}
                          >
                            {APPOINTMENT_STATUS_LABELS[appt.status]}
                          </span>
                          {appt.payment_status === 'paid' && (
                            <Badge3D variant="green" className="text-[8.5px]">
                              Pagado
                            </Badge3D>
                          )}
                        </div>
                        <p className="text-[11px] font-bold text-slate-600 mt-0.5 truncate">
                          {appt.service_summary || 'Servicio veterinario'}
                        </p>
                        <p className="text-[10.5px] font-semibold text-slate-500 flex items-center gap-1 mt-1 flex-wrap">
                          {appt.location_type === 'home_visit' ? (
                            <>
                              <MapPin className="w-3 h-3 shrink-0" /> Domicilio
                              {appt.address ? ` · ${appt.address}` : ''}
                            </>
                          ) : (
                            <>
                              <Building2 className="w-3 h-3 shrink-0" /> {branch?.name ?? appt.branch_name ?? 'Sucursal'}
                            </>
                          )}
                          {appt.driver_name && (
                            <span className="inline-flex items-center gap-1 text-indigo-600">
                              <Car className="w-3 h-3" /> {appt.driver_name}
                            </span>
                          )}
                        </p>
                      </div>
                      {appt.owner_phone && (
                        <a
                          href={`tel:${appt.owner_phone}`}
                          className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0 hover:bg-slate-100"
                          title={`Llamar a ${appt.owner_name}`}
                        >
                          <Phone className="w-4 h-4" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap pl-[76px]">
                      {actions.map((action) => {
                        const ActionIcon = action.icon;
                        return (
                          <Button3D
                            key={action.status}
                            variant={action.variant}
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleStatus(appt, action.status)}
                            icon={
                              busy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <ActionIcon className="w-3.5 h-3.5" />
                              )
                            }
                          >
                            {action.label}
                          </Button3D>
                        );
                      })}
                      {appt.location_type === 'home_visit' &&
                        !appt.assigned_driver_id &&
                        ['pending', 'confirmed'].includes(appt.status) && (
                          <Button3D
                            variant="outline"
                            size="sm"
                            disabled={busy || drivers.length === 0}
                            onClick={() => setDriverPickerFor(appt)}
                            icon={<Car className="w-3.5 h-3.5" />}
                          >
                            Asignar chofer
                          </Button3D>
                        )}
                      <Link
                        href={`/admin/pets?petId=${appt.pet_id}`}
                        className="text-[10.5px] font-black text-pawsBlue-600 inline-flex items-center gap-1 ml-auto"
                      >
                        Ver expediente <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card3D>

        {/* Columna derecha */}
        <div className="flex flex-col gap-4">
          <Card3D interactive={false} className="bg-white p-5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-3">
              <AlertCircle className="w-4 h-4 text-amber-500" /> Requieren tu atención
            </h2>
            <div className="flex flex-col gap-2">
              {attentionItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition hover:brightness-[0.98] ${item.tone}`}
                  >
                    <span className="flex items-center gap-2 text-[11.5px] font-black">
                      <Icon className="w-4 h-4" /> {item.label}
                    </span>
                    <span className="text-sm font-black">{item.count}</span>
                  </Link>
                );
              })}
            </div>
          </Card3D>

          <Card3D interactive={false} className="bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Navigation className="w-4 h-4 text-pawsBlue-500" /> Flotilla en ruta
              </h2>
              <Link href="/admin/tracking" className="text-[10px] font-black text-pawsBlue-600">
                Mapa
              </Link>
            </div>
            {homeVisitsOnRoute.length === 0 ? (
              <p className="text-[11px] font-semibold text-slate-500">
                No hay choferes en ruta ahora.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {homeVisitsOnRoute.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 bg-slate-50 rounded-2xl p-2.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-slate-800 truncate">
                        {a.driver_name ?? 'Sin chofer'} · {a.pet_name}
                      </p>
                      <p className="text-[10px] font-bold text-slate-500 truncate">
                        {a.driver_lat && a.driver_lng ? 'GPS activo' : 'Sin GPS'}
                      </p>
                    </div>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${APPOINTMENT_STATUS_COLORS[a.status]}`}
                    >
                      {APPOINTMENT_STATUS_LABELS[a.status]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card3D>

          <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-5">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Citas activas y pendientes
            </p>
            <p className="text-3xl font-black mt-1">{pending.length + active.length}</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">
              {todayCompleted.length} completadas hoy
            </p>
            <Link href="/admin/finances" className="inline-block mt-4">
              <Button3D variant="outline" size="sm" icon={<DollarSign className="w-4 h-4" />}>
                Ir a caja
              </Button3D>
            </Link>
          </Card3D>
        </div>
      </div>

      {/* Selector de chofer */}
      {driverPickerFor && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-600">
                  Visita a domicilio
                </p>
                <h3 className="text-lg font-black text-slate-900">Asignar chofer</h3>
                <p className="text-[11px] font-semibold text-slate-500">
                  {driverPickerFor.pet_name} · {driverPickerFor.address || driverPickerFor.branch_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDriverPickerFor(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2 max-h-[320px] overflow-y-auto pr-1">
              {drivers.map((driver) => (
                <button
                  key={driver.id}
                  type="button"
                  disabled={busyId === driverPickerFor.id}
                  onClick={() => void handleAssignDriver(driverPickerFor, driver.id)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-pawsBlue-50 hover:border-pawsBlue-200 p-3 text-left transition"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <UserPlus className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-black text-slate-900 truncate">{driver.full_name}</span>
                      <span className="block text-[10px] font-bold text-slate-500 truncate">
                        {driver.phone || 'Chofer'}
                      </span>
                    </span>
                  </span>
                  {busyId === driverPickerFor.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-pawsBlue-500" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

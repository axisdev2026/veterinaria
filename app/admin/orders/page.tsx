'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  INCIDENT_STATUS_LABELS,
  URGENT_STATUS_LABELS,
  WAITLIST_STATUS_LABELS,
  type AppointmentIncident,
  type CustomerOrder,
  type OrderStatus,
  type PetRecord,
  type ServiceCatalogItem,
  type UrgentRequest,
  type UrgentStatus,
  type WaitlistEntry,
} from '@/lib/operations/types';
import {
  ShoppingBag,
  Siren,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Phone,
  MapPin,
  Clock,
  Store,
  Truck,
  CheckCircle2,
  XCircle,
  PackageCheck,
  ChefHat,
  Bell,
  MessageCircle,
  ListChecks,
  UserRound,
  CalendarClock,
  ChevronRight,
  RotateCcw,
  Eye,
  Search,
} from 'lucide-react';

type Tab = 'pedidos' | 'urgencias' | 'incidencias' | 'waitlist';

const NEXT_STATUS: Partial<
  Record<
    OrderStatus,
    { status: OrderStatus; label: string; icon: React.ComponentType<{ className?: string }> }
  >
> = {
  pending: { status: 'confirmed', label: 'Confirmar', icon: CheckCircle2 },
  confirmed: { status: 'preparing', label: 'Preparar', icon: ChefHat },
  preparing: { status: 'ready', label: 'Listo', icon: Bell },
};

function waHref(phone: string | null | undefined, text: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.length === 10 ? `52${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export default function AdminOrdersPage() {
  const { branches } = useOperations();

  const [tab, setTab] = useState<Tab>('pedidos');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [urgent, setUrgent] = useState<UrgentRequest[]>([]);
  const [incidents, setIncidents] = useState<AppointmentIncident[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [pets, setPets] = useState<PetRecord[]>([]);
  const [profiles, setProfiles] = useState<api.ProfileDirectoryItem[]>([]);
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param && ['pedidos', 'urgencias', 'incidencias', 'waitlist'].includes(param)) {
      setTab(param as Tab);
    }
  }, []);

  const load = useCallback(async () => {
    const [o, u, i, w, p, prof, serv] = await Promise.allSettled([
      api.fetchAllOrders(),
      api.fetchAllUrgentRequests(),
      api.fetchAllAppointmentIncidents(),
      api.fetchAllWaitlistEntries(),
      api.fetchPets(),
      api.fetchProfilesDirectory(),
      api.fetchServices(),
    ]);
    if (o.status === 'fulfilled') setOrders(o.value);
    if (u.status === 'fulfilled') setUrgent(u.value);
    if (i.status === 'fulfilled') setIncidents(i.value);
    if (w.status === 'fulfilled') setWaitlist(w.value);
    if (p.status === 'fulfilled') setPets(p.value);
    if (prof.status === 'fulfilled') setProfiles(prof.value);
    if (serv.status === 'fulfilled') setServices(serv.value);
    const failed = [o, u, i, w].find((res) => res.status === 'rejected');
    if (failed && failed.status === 'rejected') {
      setError(
        failed.reason instanceof Error
          ? failed.reason.message
          : 'No se pudieron cargar todos los registros.'
      );
    } else {
      setError(null);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void load();
    }, 15000);
    return () => clearInterval(interval);
  }, [load]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const changeOrderStatus = async (order: CustomerOrder, status: OrderStatus) => {
    setBusyId(order.id);
    setError(null);
    try {
      await api.updateStoreOrderStatus(order.id, status);
      await load();
      flash(`Pedido actualizado a “${ORDER_STATUS_LABELS[status]}”.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el pedido.');
    } finally {
      setBusyId(null);
    }
  };

  const changeUrgentStatus = async (req: UrgentRequest, status: UrgentStatus) => {
    setBusyId(req.id);
    setError(null);
    try {
      await api.updateUrgentRequestStatus(req.id, status);
      await load();
      flash('Urgencia actualizada y cliente notificado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la urgencia.');
    } finally {
      setBusyId(null);
    }
  };

  const changeIncidentStatus = async (
    inc: AppointmentIncident,
    status: AppointmentIncident['status']
  ) => {
    setBusyId(inc.id);
    setError(null);
    try {
      await api.updateIncidentStatus(inc.id, status);
      await load();
      flash('Incidencia actualizada y cliente notificado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la incidencia.');
    } finally {
      setBusyId(null);
    }
  };

  const changeWaitlistStatus = async (entry: WaitlistEntry, status: WaitlistEntry['status']) => {
    setBusyId(entry.id);
    setError(null);
    try {
      await api.updateWaitlistEntryStatus(entry.id, status);
      await load();
      flash(
        status === 'notified'
          ? 'Avisamos al cliente que hay un espacio disponible.'
          : 'Lista de espera actualizada.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la lista de espera.');
    } finally {
      setBusyId(null);
    }
  };

  const petMap = useMemo(() => new Map(pets.map((p) => [p.id, p])), [pets]);
  const profileMap = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const serviceMap = useMemo(() => new Map(services.map((s) => [s.id, s])), [services]);

  const activeOrders = useMemo(
    () => orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)),
    [orders]
  );
  const openUrgent = useMemo(
    () => urgent.filter((u) => u.status === 'open' || u.status === 'contacted'),
    [urgent]
  );
  const openIncidents = useMemo(
    () => incidents.filter((i) => i.status !== 'resolved'),
    [incidents]
  );
  const activeWaitlist = useMemo(
    () => waitlist.filter((w) => w.status === 'waiting' || w.status === 'notified'),
    [waitlist]
  );

  const q = search.trim().toLowerCase();

  const filteredOrders = useMemo(
    () =>
      !q
        ? orders
        : orders.filter(
            (o) =>
              (o.client_name ?? '').toLowerCase().includes(q) ||
              (o.branch_name ?? '').toLowerCase().includes(q) ||
              o.id.toLowerCase().includes(q) ||
              (o.items ?? []).some((item) => item.name.toLowerCase().includes(q))
          ),
    [orders, q]
  );

  const filteredUrgent = useMemo(
    () =>
      !q
        ? urgent
        : urgent.filter((u) => {
            const pet = u.pet_id ? petMap.get(u.pet_id) : null;
            const client = profileMap.get(u.client_id);
            return (
              u.symptoms.toLowerCase().includes(q) ||
              (pet?.name ?? '').toLowerCase().includes(q) ||
              (client?.full_name ?? '').toLowerCase().includes(q) ||
              (u.phone ?? '').includes(q)
            );
          }),
    [urgent, q, petMap, profileMap]
  );

  const filteredIncidents = useMemo(
    () =>
      !q
        ? incidents
        : incidents.filter((i) => {
            const client = profileMap.get(i.client_id);
            return (
              i.description.toLowerCase().includes(q) ||
              i.category.toLowerCase().includes(q) ||
              (client?.full_name ?? '').toLowerCase().includes(q)
            );
          }),
    [incidents, q, profileMap]
  );

  const filteredWaitlist = useMemo(
    () =>
      !q
        ? waitlist
        : waitlist.filter((w) => {
            const pet = w.pet_id ? petMap.get(w.pet_id) : null;
            const client = profileMap.get(w.client_id);
            const service = w.service_id ? serviceMap.get(w.service_id) : null;
            return (
              (pet?.name ?? '').toLowerCase().includes(q) ||
              (client?.full_name ?? '').toLowerCase().includes(q) ||
              (service?.title ?? '').toLowerCase().includes(q) ||
              (w.notes ?? '').toLowerCase().includes(q)
            );
          }),
    [waitlist, q, petMap, profileMap, serviceMap]
  );

  const tabs: { id: Tab; label: string; count: number | null; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'pedidos', label: 'Pedidos de tienda', count: activeOrders.length, icon: ShoppingBag },
    { id: 'urgencias', label: 'Urgencias 24h', count: openUrgent.length, icon: Siren },
    { id: 'incidencias', label: 'Incidencias', count: openIncidents.length, icon: AlertTriangle },
    { id: 'waitlist', label: 'Lista de espera', count: activeWaitlist.length, icon: ListChecks },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">
            Operación y atención al cliente
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Pedidos y alertas
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Da seguimiento a pedidos de tienda, urgencias 24h, incidencias y lista de espera. Cada cambio avisa al
            cliente en su app.
          </p>
        </div>
        <Button3D
          variant="outline"
          size="sm"
          onClick={() => {
            setRefreshing(true);
            void load();
          }}
          disabled={refreshing}
          icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
        >
          Actualizar
        </Button3D>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex gap-2 flex-wrap flex-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[11.5px] font-black border transition ${
                  tab === t.id
                    ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" /> {t.label}
                {t.count != null && (
                  <span
                    className={`ml-0.5 min-w-[20px] rounded-full px-1.5 py-0.5 text-[9px] ${
                      tab === t.id ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, mascota, pedido..."
            className="w-full rounded-2xl border border-slate-200 bg-white pl-10 pr-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-pawsBlue-400"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-black uppercase">Cargando...</span>
        </div>
      ) : tab === 'pedidos' ? (
        filteredOrders.length === 0 ? (
          <Card3D interactive={false} className="bg-white text-center py-12">
            <ShoppingBag className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-sm font-black text-slate-700 mt-2">Sin pedidos por ahora</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">
              Los pedidos que hagan los clientes desde la tienda aparecerán aquí.
            </p>
          </Card3D>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredOrders.map((order) => {
              const next = NEXT_STATUS[order.status];
              const isDelivery = order.fulfillment === 'delivery';
              const busy = busyId === order.id;
              const client = profileMap.get(order.client_id);
              const active = !['delivered', 'cancelled'].includes(order.status);
              return (
                <Card3D key={order.id} interactive={false} className="bg-white p-4 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900">
                        {order.client_name || client?.full_name || 'Cliente'} · #
                        {order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 mt-0.5">
                        {isDelivery ? <Truck className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                        {isDelivery ? 'Entrega a domicilio' : 'Recoger en sucursal'} ·{' '}
                        {order.branch_name || 'Sucursal'}
                      </p>
                      <p className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" /> {api.formatDateTime(order.created_at)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                          ORDER_STATUS_COLORS[order.status]
                        }`}
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                      <Badge3D
                        variant={
                          order.payment_status === 'paid'
                            ? 'green'
                            : order.payment_status === 'refunded'
                            ? 'slate'
                            : 'amber'
                        }
                        className="text-[9px]"
                      >
                        {order.payment_status === 'paid'
                          ? 'Pagado'
                          : order.payment_status === 'refunded'
                          ? 'Reembolsado'
                          : 'Pago pendiente'}
                      </Badge3D>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-3 flex flex-col gap-1">
                    {(order.items ?? []).map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-[11px] font-bold text-slate-700"
                      >
                        <span>
                          <span className="text-pawsBlue-600">{item.quantity}×</span> {item.name}
                        </span>
                        <span>{api.formatMoney(item.line_subtotal + item.line_tax)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-1.5 mt-1 border-t border-slate-200 text-xs font-black text-slate-900">
                      <span>Total</span>
                      <span>{api.formatMoney(order.total)}</span>
                    </div>
                  </div>

                  <div className="text-[11px] font-bold text-slate-600 flex flex-col gap-1">
                    {order.address && (
                      <span className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> {order.address}
                      </span>
                    )}
                    <span>
                      Pago: <span className="capitalize">{order.payment_method}</span>
                    </span>
                    {order.notes && (
                      <span className="bg-amber-50 border border-amber-100 rounded-xl px-2.5 py-2 text-amber-800">
                        Notas: {order.notes}
                      </span>
                    )}
                  </div>

                  {active ? (
                    <div className="flex gap-2 flex-wrap pt-2 border-t border-slate-100">
                      {next && (
                        <Button3D
                          variant="blue"
                          size="sm"
                          disabled={busy}
                          onClick={() => void changeOrderStatus(order, next.status)}
                          icon={
                            busy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <next.icon className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          {next.label}
                        </Button3D>
                      )}
                      {order.status === 'ready' && isDelivery && (
                        <Button3D
                          variant="blue"
                          size="sm"
                          disabled={busy}
                          onClick={() => void changeOrderStatus(order, 'out_for_delivery')}
                          icon={<Truck className="w-3.5 h-3.5" />}
                        >
                          En camino
                        </Button3D>
                      )}
                      {((order.status === 'ready' && !isDelivery) ||
                        order.status === 'out_for_delivery') && (
                        <Button3D
                          variant="green"
                          size="sm"
                          disabled={busy}
                          onClick={() => void changeOrderStatus(order, 'delivered')}
                          icon={<PackageCheck className="w-3.5 h-3.5" />}
                        >
                          Entregado
                        </Button3D>
                      )}
                      {['pending', 'confirmed'].includes(order.status) && (
                        <Button3D
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            if (window.confirm('¿Cancelar este pedido? Se devolverá el stock.')) {
                              void changeOrderStatus(order, 'cancelled');
                            }
                          }}
                          className="text-rose-600 border-rose-200"
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Cancelar
                        </Button3D>
                      )}
                      {order.payment_status === 'pending' && (
                        <Link
                          href="/admin/finances"
                          className="ml-auto text-[10.5px] font-black text-pawsBlue-600 inline-flex items-center gap-1"
                        >
                          Cobrar en caja <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  ) : (
                    <p className="text-[10px] font-bold text-slate-400 pt-2 border-t border-slate-100">
                      Pedido finalizado · {ORDER_STATUS_LABELS[order.status]}
                    </p>
                  )}
                </Card3D>
              );
            })}
          </div>
        )
      ) : tab === 'urgencias' ? (
        filteredUrgent.length === 0 ? (
          <Card3D interactive={false} className="bg-white text-center py-12">
            <Siren className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-sm font-black text-slate-700 mt-2">Sin solicitudes de urgencia</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">
              Las urgencias enviadas desde la app del cliente aparecen aquí al instante.
            </p>
          </Card3D>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredUrgent.map((u) => {
              const busy = busyId === u.id;
              const pet = u.pet_id ? petMap.get(u.pet_id) : null;
              const client = profileMap.get(u.client_id);
              const branch = u.branch_id ? branchMap.get(u.branch_id) : null;
              const wa = waHref(
                u.phone,
                `Hola ${client?.full_name ?? ''}, te contactamos de Vet3D por la urgencia de ${pet?.name ?? 'tu mascota'}.`
              );
              return (
                <Card3D
                  key={u.id}
                  interactive={false}
                  className={`bg-white p-4 flex flex-col gap-2.5 ${
                    u.status === 'open' ? 'border-rose-200' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                        <Siren className="w-4 h-4 text-rose-500" /> Urgencia 24h
                        {pet ? ` · ${pet.name}` : ''}
                      </p>
                      <p className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <UserRound className="w-3 h-3" /> {client?.full_name ?? 'Cliente'}
                        {branch && (
                          <>
                            <span>·</span>
                            <span>{branch.name}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>{api.formatDateTime(u.created_at)}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                        u.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : u.status === 'cancelled'
                          ? 'bg-slate-50 text-slate-500 border-slate-200'
                          : u.status === 'contacted'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {URGENT_STATUS_LABELS[u.status]}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-slate-700 bg-rose-50 border border-rose-100 rounded-xl p-3">
                    {u.symptoms}
                  </p>

                  {u.phone && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <a
                        href={`tel:${u.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10.5px] font-black text-slate-700"
                      >
                        <Phone className="w-3.5 h-3.5" /> {u.phone}
                      </a>
                      {wa && (
                        <a
                          href={wa}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10.5px] font-black text-emerald-700"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 flex-wrap pt-2 border-t border-slate-100">
                    {u.status === 'open' && (
                      <Button3D
                        variant="blue"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeUrgentStatus(u, 'contacted')}
                        icon={busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Phone className="w-3.5 h-3.5" />}
                      >
                        Marcar en contacto
                      </Button3D>
                    )}
                    {['open', 'contacted'].includes(u.status) && (
                      <>
                        <Button3D
                          variant="green"
                          size="sm"
                          disabled={busy}
                          onClick={() => void changeUrgentStatus(u, 'resolved')}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        >
                          Resolver
                        </Button3D>
                        <Button3D
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => void changeUrgentStatus(u, 'cancelled')}
                          className="text-rose-600 border-rose-200"
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Cancelar
                        </Button3D>
                      </>
                    )}
                    {['resolved', 'cancelled'].includes(u.status) && (
                      <Button3D
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeUrgentStatus(u, 'open')}
                        icon={<RotateCcw className="w-3.5 h-3.5" />}
                      >
                        Reabrir
                      </Button3D>
                    )}
                  </div>
                </Card3D>
              );
            })}
          </div>
        )
      ) : tab === 'incidencias' ? (
        filteredIncidents.length === 0 ? (
          <Card3D interactive={false} className="bg-white text-center py-12">
            <AlertTriangle className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-sm font-black text-slate-700 mt-2">Sin incidencias reportadas</p>
            <p className="text-[11px] font-semibold text-slate-400 mt-1">
              Los reportes de los clientes sobre citas o choferes aparecen aquí.
            </p>
          </Card3D>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredIncidents.map((inc) => {
              const busy = busyId === inc.id;
              const client = profileMap.get(inc.client_id);
              return (
                <Card3D key={inc.id} interactive={false} className="bg-white p-4 flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-slate-900 capitalize">{inc.category}</p>
                      <p className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <UserRound className="w-3 h-3" /> {client?.full_name ?? 'Cliente'}
                        <span>·</span>
                        <span>{api.formatDateTime(inc.created_at)}</span>
                      </p>
                    </div>
                    <Badge3D
                      variant={inc.status === 'resolved' ? 'green' : inc.status === 'in_review' ? 'amber' : 'pink'}
                      className="text-[9px] shrink-0"
                    >
                      {INCIDENT_STATUS_LABELS[inc.status]}
                    </Badge3D>
                  </div>
                  <p className="text-xs font-semibold text-slate-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                    {inc.description}
                  </p>
                  <Link
                    href="/admin/pets"
                    className="text-[10.5px] font-black text-pawsBlue-600 inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Cita #{inc.appointment_id.slice(0, 8).toUpperCase()} · ver
                    pacientes
                  </Link>
                  <div className="flex gap-2 flex-wrap pt-2 border-t border-slate-100">
                    {inc.status === 'open' && (
                      <Button3D
                        variant="amber"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeIncidentStatus(inc, 'in_review')}
                        icon={busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
                      >
                        En revisión
                      </Button3D>
                    )}
                    {inc.status !== 'resolved' && (
                      <Button3D
                        variant="green"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeIncidentStatus(inc, 'resolved')}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Resolver
                      </Button3D>
                    )}
                    {inc.status !== 'open' && (
                      <Button3D
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeIncidentStatus(inc, 'open')}
                        icon={<RotateCcw className="w-3.5 h-3.5" />}
                      >
                        Reabrir
                      </Button3D>
                    )}
                  </div>
                </Card3D>
              );
            })}
          </div>
        )
      ) : filteredWaitlist.length === 0 ? (
        <Card3D interactive={false} className="bg-white text-center py-12">
          <ListChecks className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700 mt-2">Lista de espera vacía</p>
          <p className="text-[11px] font-semibold text-slate-400 mt-1">
            Cuando un cliente no encuentre horario y se anote en espera, aparecerá aquí.
          </p>
        </Card3D>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {filteredWaitlist.map((w) => {
            const busy = busyId === w.id;
            const pet = w.pet_id ? petMap.get(w.pet_id) : null;
            const client = profileMap.get(w.client_id);
            const branch = branchMap.get(w.branch_id);
            const service = w.service_id ? serviceMap.get(w.service_id) : null;
            const wa = waHref(
              client?.phone,
              `Hola ${client?.full_name ?? ''}, se liberó un espacio en Vet3D para ${pet?.name ?? 'tu mascota'}${service ? ` (${service.title})` : ''}. ¡Agenda tu cita desde la app!`
            );
            const open = w.status === 'waiting' || w.status === 'notified';
            return (
              <Card3D key={w.id} interactive={false} className="bg-white p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-900 truncate">
                      {pet?.name ?? 'Mascota'} · {client?.full_name ?? 'Cliente'}
                    </p>
                    <p className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <UserRound className="w-3 h-3" /> {client?.phone || client?.email || 'Sin contacto'}
                      {branch && (
                        <>
                          <span>·</span>
                          <span>{branch.name}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <Badge3D
                    variant={w.status === 'waiting' ? 'amber' : w.status === 'notified' ? 'blue' : w.status === 'booked' ? 'green' : 'slate'}
                    className="text-[9px] shrink-0"
                  >
                    {WAITLIST_STATUS_LABELS[w.status]}
                  </Badge3D>
                </div>

                <div className="bg-slate-50 rounded-2xl p-3 text-[11px] font-bold text-slate-600 flex flex-col gap-1">
                  {service && <span>Servicio: {service.title}</span>}
                  {w.preferred_date && (
                    <span className="flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-pawsBlue-500" />{' '}
                      {api.formatDateLong(w.preferred_date)}
                      {w.preferred_time_start ? ` · ${api.formatTime(w.preferred_time_start)}` : ''}
                      {w.preferred_time_end ? ` a ${api.formatTime(w.preferred_time_end)}` : ''}
                    </span>
                  )}
                  <span className="text-[10px] font-semibold text-slate-400">
                    Solicitado el {api.formatDateTime(w.created_at)}
                  </span>
                  {w.notes && <span className="text-slate-600">Notas: {w.notes}</span>}
                </div>

                {open && (
                  <div className="flex gap-2 flex-wrap pt-2 border-t border-slate-100">
                    {w.status === 'waiting' && (
                      <Button3D
                        variant="blue"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeWaitlistStatus(w, 'notified')}
                        icon={busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                      >
                        Avisar espacio disponible
                      </Button3D>
                    )}
                    {w.status === 'notified' && (
                      <Button3D
                        variant="green"
                        size="sm"
                        disabled={busy}
                        onClick={() => void changeWaitlistStatus(w, 'booked')}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        Marcar agendado
                      </Button3D>
                    )}
                    <Button3D
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void changeWaitlistStatus(w, 'cancelled')}
                      className="text-rose-600 border-rose-200"
                      icon={<XCircle className="w-3.5 h-3.5" />}
                    >
                      Cancelar
                    </Button3D>
                    {client?.phone && (
                      <a
                        href={`tel:${client.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10.5px] font-black text-slate-700"
                      >
                        <Phone className="w-3.5 h-3.5" /> Llamar
                      </a>
                    )}
                    {wa && (
                      <a
                        href={wa}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[10.5px] font-black text-emerald-700"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                  </div>
                )}
                {!open && (
                  <Button3D
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => void changeWaitlistStatus(w, 'waiting')}
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Reabrir en espera
                  </Button3D>
                )}
              </Card3D>
            );
          })}
        </div>
      )}
    </div>
  );
}

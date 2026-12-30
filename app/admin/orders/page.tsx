'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import * as api from '@/lib/operations/api';
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  INCIDENT_STATUS_LABELS,
  URGENT_STATUS_LABELS,
  type AppointmentIncident,
  type CustomerOrder,
  type OrderStatus,
  type UrgentRequest,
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
} from 'lucide-react';

type Tab = 'pedidos' | 'urgencias' | 'incidencias';

const NEXT_STATUS: Partial<Record<OrderStatus, { status: OrderStatus; label: string; icon: React.ComponentType<{ className?: string }> }>> = {
  pending: { status: 'confirmed', label: 'Confirmar', icon: CheckCircle2 },
  confirmed: { status: 'preparing', label: 'Preparar', icon: ChefHat },
  preparing: { status: 'ready', label: 'Listo', icon: Bell },
};

export default function AdminOrdersPage() {
  const [tab, setTab] = useState<Tab>('pedidos');
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [urgent, setUrgent] = useState<UrgentRequest[]>([]);
  const [incidents, setIncidents] = useState<AppointmentIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, u, i] = await Promise.all([
        api.fetchAllOrders().catch(() => [] as CustomerOrder[]),
        api.fetchAllUrgentRequests().catch(() => [] as UrgentRequest[]),
        api.fetchAllAppointmentIncidents().catch(() => [] as AppointmentIncident[]),
      ]);
      setOrders(o);
      setUrgent(u);
      setIncidents(i);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los registros.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void load();
    }, 15000);
    return () => clearInterval(interval);
  }, [load]);

  const changeStatus = async (order: CustomerOrder, status: OrderStatus) => {
    setBusyId(order.id);
    try {
      await api.updateStoreOrderStatus(order.id, status);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el pedido.');
    } finally {
      setBusyId(null);
    }
  };

  const activeOrders = useMemo(
    () => orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)),
    [orders]
  );
  const openUrgent = urgent.filter((u) => u.status === 'open' || u.status === 'contacted');

  return (
    <div className="p-4 md:p-8 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">Operación</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Pedidos y alertas</h1>
          <p className="text-xs font-semibold text-slate-500">
            Gestiona pedidos de tienda, urgencias 24h e incidencias de clientes.
          </p>
        </div>
        <Button3D variant="outline" size="sm" onClick={() => void load()} icon={<RefreshCw className="w-4 h-4" />}>
          Actualizar
        </Button3D>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="flex gap-2 flex-wrap">
        {(
          [
            { id: 'pedidos', label: `Pedidos (${activeOrders.length})`, icon: ShoppingBag },
            { id: 'urgencias', label: `Urgencias (${openUrgent.length})`, icon: Siren },
            { id: 'incidencias', label: `Incidencias (${incidents.length})`, icon: AlertTriangle },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-black border transition ${
                tab === t.id
                  ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                  : 'bg-white border-slate-200 text-slate-600'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" /> <span className="text-xs font-black uppercase">Cargando...</span>
        </div>
      ) : tab === 'pedidos' ? (
        orders.length === 0 ? (
          <Card3D interactive={false} className="text-center py-12">
            <ShoppingBag className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-sm font-black text-slate-700 mt-2">Sin pedidos por ahora</p>
          </Card3D>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {orders.map((order) => {
              const next = NEXT_STATUS[order.status];
              const isDelivery = order.fulfillment === 'delivery';
              return (
                <Card3D key={order.id} interactive={false} className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900">
                        {order.client_name || 'Cliente'} · #{order.id.slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5 mt-0.5">
                        {isDelivery ? <Truck className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                        {isDelivery ? 'Entrega a domicilio' : 'Recoger en sucursal'} · {order.branch_name || 'Sucursal'}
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
                        variant={order.payment_status === 'paid' ? 'green' : order.payment_status === 'refunded' ? 'slate' : 'amber'}
                        className="text-[9px]"
                      >
                        {order.payment_status === 'paid' ? 'Pagado' : order.payment_status === 'refunded' ? 'Reembolsado' : 'Pago pendiente'}
                      </Badge3D>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-3 flex flex-col gap-1">
                    {(order.items ?? []).map((item) => (
                      <div key={item.id} className="flex justify-between text-[11px] font-bold text-slate-700">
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

                  {!['delivered', 'cancelled'].includes(order.status) && (
                    <div className="flex gap-2 flex-wrap">
                      {next && (
                        <Button3D
                          variant="blue"
                          size="sm"
                          disabled={busyId === order.id}
                          onClick={() => void changeStatus(order, next.status)}
                          icon={busyId === order.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <next.icon className="w-3.5 h-3.5" />}
                        >
                          {next.label}
                        </Button3D>
                      )}
                      {order.status === 'ready' && isDelivery && (
                        <Button3D
                          variant="blue"
                          size="sm"
                          disabled={busyId === order.id}
                          onClick={() => void changeStatus(order, 'out_for_delivery')}
                          icon={<Truck className="w-3.5 h-3.5" />}
                        >
                          En camino
                        </Button3D>
                      )}
                      {['ready', 'out_for_delivery'].includes(order.status) && (
                        <Button3D
                          variant="green"
                          size="sm"
                          disabled={busyId === order.id}
                          onClick={() => void changeStatus(order, 'delivered')}
                          icon={<PackageCheck className="w-3.5 h-3.5" />}
                        >
                          Entregado
                        </Button3D>
                      )}
                      {['pending', 'confirmed'].includes(order.status) && (
                        <Button3D
                          variant="outline"
                          size="sm"
                          disabled={busyId === order.id}
                          onClick={() => {
                            if (window.confirm('¿Cancelar este pedido?')) void changeStatus(order, 'cancelled');
                          }}
                          className="text-rose-600 border-rose-200"
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Cancelar
                        </Button3D>
                      )}
                    </div>
                  )}
                </Card3D>
              );
            })}
          </div>
        )
      ) : tab === 'urgencias' ? (
        urgent.length === 0 ? (
          <Card3D interactive={false} className="text-center py-12">
            <Siren className="w-9 h-9 mx-auto text-slate-300" />
            <p className="text-sm font-black text-slate-700 mt-2">Sin solicitudes de urgencia</p>
          </Card3D>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {urgent.map((u) => (
              <Card3D key={u.id} interactive={false} className="flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-black text-slate-900">Urgencia 24h</p>
                    <p className="text-[10px] font-bold text-slate-500">{api.formatDateTime(u.created_at)}</p>
                  </div>
                  <span
                    className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                      u.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : u.status === 'cancelled'
                        ? 'bg-slate-50 text-slate-500 border-slate-200'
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
                  <a
                    href={`tel:${u.phone}`}
                    className="inline-flex items-center gap-1.5 text-xs font-black text-pawsBlue-600"
                  >
                    <Phone className="w-3.5 h-3.5" /> {u.phone}
                  </a>
                )}
              </Card3D>
            ))}
          </div>
        )
      ) : incidents.length === 0 ? (
        <Card3D interactive={false} className="text-center py-12">
          <AlertTriangle className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700 mt-2">Sin incidencias reportadas</p>
        </Card3D>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {incidents.map((inc) => (
            <Card3D key={inc.id} interactive={false} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-black text-slate-900 capitalize">{inc.category}</p>
                  <p className="text-[10px] font-bold text-slate-500">{api.formatDateTime(inc.created_at)}</p>
                </div>
                <Badge3D variant={inc.status === 'resolved' ? 'green' : 'amber'} className="text-[9px]">
                  {INCIDENT_STATUS_LABELS[inc.status]}
                </Badge3D>
              </div>
              <p className="text-xs font-semibold text-slate-700 bg-amber-50 border border-amber-100 rounded-xl p-3">
                {inc.description}
              </p>
              <p className="text-[10px] font-bold text-slate-400">
                Cita #{inc.appointment_id.slice(0, 8).toUpperCase()}
              </p>
            </Card3D>
          ))}
        </div>
      )}
    </div>
  );
}

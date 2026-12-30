'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button3D } from '@/components/ui/client';
import { SkeletonList } from '@/components/ui/client/Skeleton';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import * as api from '@/lib/operations/api';
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  type CustomerOrder,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  Package,
  ChevronRight,
  ShoppingBag,
  Store,
  Truck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Wallet,
} from 'lucide-react';

const ACTIVE: CustomerOrder['status'][] = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'];

export default function ClientOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'active' | 'history'>('active');

  const load = useCallback(async () => {
    try {
      const data = await api.fetchMyOrders();
      setOrders(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar tus pedidos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    if (tab === 'active') return orders.filter((o) => ACTIVE.includes(o.status));
    return orders.filter((o) => !ACTIVE.includes(o.status));
  }, [orders, tab]);

  const activeCount = orders.filter((o) => ACTIVE.includes(o.status)).length;

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonList count={3} />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={load}>
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-10 h-10 rounded-full bg-white border border-line shadow-card flex items-center justify-center text-ink-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Tienda Paws</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight">Mis pedidos</h1>
          </div>
          <Link
            href="/client/shop"
            className="w-10 h-10 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-brand"
            title="Ir a la tienda"
          >
            <ShoppingBag className="w-4 h-4" />
          </Link>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex flex-col gap-2">
            <span className="flex items-start gap-2"><AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}</span>
            <Button3D variant="outline" size="sm" onClick={() => void load()}>Reintentar</Button3D>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 bg-white rounded-2xl border border-line p-1 shadow-card">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`h-10 rounded-xl text-[11px] font-black transition ${
              tab === 'active' ? 'bg-brand-500 text-white shadow-brand' : 'text-ink-500'
            }`}
          >
            En curso {activeCount > 0 ? `(${activeCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`h-10 rounded-xl text-[11px] font-black transition ${
              tab === 'history' ? 'bg-ink-900 text-white' : 'text-ink-500'
            }`}
          >
            Historial
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="rappi-card text-center py-10 px-4 border-dashed">
            <Package className="w-10 h-10 mx-auto text-ink-300" />
            <p className="font-black text-sm text-ink-800 mt-3">
              {tab === 'active' ? 'No tienes pedidos en curso' : 'Aún no tienes pedidos anteriores'}
            </p>
            <p className="text-[11px] font-semibold text-ink-500 mt-1">
              Alimentos, medicamentos y accesorios con entrega o recogida en sucursal.
            </p>
            <Link href="/client/shop" className="inline-block mt-4">
              <Button3D variant="naranja" size="sm" icon={<ShoppingBag className="w-4 h-4" />}>
                Ir a la tienda
              </Button3D>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {visible.map((order) => (
              <Link key={order.id} href={`/client/orders/${order.id}`} className="rappi-card p-4 block">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      {order.fulfillment === 'delivery' ? <Truck className="w-5 h-5" /> : <Store className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-black text-sm text-ink-900 truncate">
                        {order.branch_name || 'Tienda Paws'}
                      </p>
                      <p className="text-[10px] font-bold text-ink-500 mt-0.5">
                        {api.formatDateTime(order.created_at)} · {order.items?.length ?? 0} producto(s)
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
                      ORDER_STATUS_COLORS[order.status]
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </span>
                </div>

                {order.items && order.items.length > 0 && (
                  <p className="mt-3 text-[10.5px] font-semibold text-ink-500 line-clamp-1">
                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </p>
                )}

                <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-line">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-ink-900">{api.formatMoney(order.total)}</span>
                    <span
                      className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${
                        order.payment_status === 'paid'
                          ? 'bg-mint-50 text-mint-700 border-mint-200'
                          : order.payment_status === 'refunded'
                          ? 'bg-ink-50 text-ink-500 border-line'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {order.payment_status === 'paid' ? 'Pagado' : order.payment_status === 'refunded' ? 'Reembolsado' : 'Pago pendiente'}
                    </span>
                  </div>
                  <span className="text-[10px] font-black text-brand-600 flex items-center gap-1">
                    {ACTIVE.includes(order.status) ? (
                      <>Seguir <ChevronRight className="w-3.5 h-3.5" /></>
                    ) : (
                      <>Ver detalle <ChevronRight className="w-3.5 h-3.5" /></>
                    )}
                  </span>
                </div>

                {order.status === 'ready' && (
                  <p className="mt-2 text-[10px] font-black text-mint-700 bg-mint-50 border border-mint-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Listo para recoger en sucursal
                  </p>
                )}
                {order.status === 'out_for_delivery' && (
                  <p className="mt-2 text-[10px] font-black text-violet-700 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> Tu pedido va en camino
                  </p>
                )}
                {order.status === 'delivered' && order.payment_status === 'pending' && (
                  <p className="mt-2 text-[10px] font-black text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <Wallet className="w-3.5 h-3.5" /> Pendiente de pago
                  </p>
                )}
                {order.status === 'cancelled' && (
                  <p className="mt-2 text-[10px] font-black text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2 flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5" /> Pedido cancelado
                  </p>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
}

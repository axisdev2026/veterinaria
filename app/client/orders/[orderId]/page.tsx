'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button3D, Badge3D } from '@/components/ui/client';
import { SkeletonCard } from '@/components/ui/client/Skeleton';
import { QrCode } from '@/components/ui/client/QrCode';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { createClient } from '@/lib/supabase/client';
import * as api from '@/lib/operations/api';
import { hapticSuccess } from '@/lib/native/haptics';
import {
  ORDER_STATUS_COLORS,
  ORDER_STATUS_LABELS,
  type CustomerOrder,
  type OrderStatus,
  type PaymentReceipt,
} from '@/lib/operations/types';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Store,
  Truck,
  MapPin,
  ShoppingBag,
  Wallet,
  XCircle,
  AlertCircle,
  Loader2,
  Receipt,
  ChefHat,
  PackageCheck,
} from 'lucide-react';

const FLOW_PICKUP: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'delivered'];
const FLOW_DELIVERY: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];

const STEP_LABEL: Record<OrderStatus, string> = {
  pending: 'Pedido recibido',
  confirmed: 'Confirmado por la tienda',
  preparing: 'En preparación',
  ready: 'Listo para recoger',
  out_for_delivery: 'En camino a tu domicilio',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

const ACTIVE: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'];

export default function ClientOrderDetailPage() {
  const params = useParams<{ orderId: string }>();
  const orderId = params.orderId;
  const router = useRouter();
  const toast = useToast();
  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [orders, receipts] = await Promise.all([
        api.fetchMyOrders(),
        api.fetchPaymentReceipts().catch(() => [] as PaymentReceipt[]),
      ]);
      const found = orders.find((o) => o.id === orderId) ?? null;
      setOrder(found);
      setReceipt(receipts.find((r) => r.order_id === orderId && r.status === 'paid') ?? null);
      setError(found ? null : 'No encontramos este pedido en tu cuenta.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el pedido.');
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  // Realtime + respaldo por polling mientras el pedido está activo.
  useEffect(() => {
    if (!orderId) return undefined;
    const supabase = createClient();
    const channel = supabase
      .channel(`client-order-${orderId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customer_orders', filter: `id=eq.${orderId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orderId, load]);

  useEffect(() => {
    if (!order || !ACTIVE.includes(order.status)) return undefined;
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void load();
    }, 10000);
    return () => clearInterval(interval);
  }, [order, load]);

  const handleCancel = async () => {
    if (!order) return;
    if (!window.confirm('¿Cancelar este pedido? Si ya lo pagaste, se reembolsará.')) return;
    setBusy(true);
    try {
      await api.cancelStoreOrder(order.id);
      await hapticSuccess();
      toast.info('Pedido cancelado');
      await load();
    } catch (err) {
      toast.error('No se pudo cancelar', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const handlePay = async () => {
    if (!order) return;
    setBusy(true);
    try {
      const paid = await api.payOrder(order.id);
      setReceipt(paid);
      await hapticSuccess();
      toast.success('Pago confirmado', `Comprobante ${paid.reference}`);
      await load();
    } catch (err) {
      toast.error('No se pudo procesar el pago', err instanceof Error ? err.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const flow = useMemo(
    () => (order?.fulfillment === 'delivery' ? FLOW_DELIVERY : FLOW_PICKUP),
    [order?.fulfillment]
  );

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 px-4 text-center">
        <AlertCircle className="w-10 h-10 text-ink-300" />
        <p className="font-black text-ink-800">{error || 'Pedido no encontrado'}</p>
        <Link href="/client/orders">
          <Button3D variant="naranja" size="sm">Ver mis pedidos</Button3D>
        </Link>
      </div>
    );
  }

  const currentIndex = flow.indexOf(order.status);
  const isActive = ACTIVE.includes(order.status);
  const shortId = order.id.slice(0, 8).toUpperCase();
  const pickupQr = `${typeof window !== 'undefined' ? window.location.origin : ''}/client/orders/${order.id}`;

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
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Pedido #{shortId}</p>
            <h1 className="text-xl font-black text-ink-900 leading-tight truncate">
              {order.branch_name || 'Tienda Paws'}
            </h1>
          </div>
          <span
            className={`shrink-0 text-[9px] font-black uppercase px-2.5 py-1 rounded-full border ${
              ORDER_STATUS_COLORS[order.status]
            }`}
          >
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        </div>

        {/* Estado principal */}
        {order.status === 'cancelled' ? (
          <div className="rounded-3xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3">
            <XCircle className="w-7 h-7 text-rose-500 shrink-0" />
            <div>
              <p className="font-black text-sm text-rose-800">Pedido cancelado</p>
              <p className="text-[11px] font-semibold text-rose-600">
                {order.payment_status === 'refunded'
                  ? 'Tu pago fue reembolsado.'
                  : 'No se realizó ningún cargo.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-gradient-to-br from-brand-500 to-brand-400 text-white p-4 shadow-brand">
            <p className="text-[10px] font-black uppercase tracking-widest text-white/75">
              {order.fulfillment === 'delivery' ? 'Entrega a domicilio' : 'Recoger en sucursal'}
            </p>
            <p className="text-lg font-black mt-0.5">{STEP_LABEL[order.status]}</p>
            <p className="text-[11px] font-semibold text-white/85 mt-1">
              {order.status === 'delivered'
                ? '¡Gracias por tu compra!'
                : order.fulfillment === 'delivery'
                ? order.address || 'Dirección de entrega registrada'
                : order.branch_name || 'Te esperamos en la sucursal'}
            </p>
          </div>
        )}

        {/* Línea de tiempo */}
        {order.status !== 'cancelled' && (
          <div className="rappi-card p-4">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500 mb-3">Sigue tu pedido</p>
            <div className="flex flex-col gap-2.5">
              {flow.map((status, idx) => {
                const done = currentIndex >= idx;
                const current = currentIndex === idx;
                const Icon =
                  status === 'pending'
                    ? Clock
                    : status === 'confirmed'
                    ? CheckCircle2
                    : status === 'preparing'
                    ? ChefHat
                    : status === 'ready' || status === 'out_for_delivery'
                    ? status === 'ready'
                      ? Store
                      : Truck
                    : PackageCheck;
                return (
                  <div key={status} className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        done ? 'bg-mint-500 text-white' : 'bg-ink-100 text-ink-300'
                      } ${current && isActive ? 'ring-4 ring-mint-100' : ''}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[11.5px] font-black ${done ? 'text-ink-900' : 'text-ink-400'}`}>
                        {STEP_LABEL[status]}
                      </p>
                    </div>
                    {current && isActive && (
                      <span className="text-[9px] font-black uppercase text-brand-600 bg-brand-50 border border-brand-100 rounded-full px-2 py-0.5">
                        Ahora
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pago */}
        <div className="rappi-card p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Pago</p>
            <Badge3D
              variant={order.payment_status === 'paid' ? 'green' : order.payment_status === 'refunded' ? 'slate' : 'amber'}
              className="text-[9px]"
            >
              {order.payment_status === 'paid' ? 'Pagado' : order.payment_status === 'refunded' ? 'Reembolsado' : 'Pendiente'}
            </Badge3D>
          </div>
          {receipt ? (
            <div className="bg-mint-50 border border-mint-100 rounded-2xl p-3 flex items-start gap-2.5">
              <Receipt className="w-4 h-4 text-mint-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-[11px] font-black text-mint-800">Comprobante {receipt.reference}</p>
                <p className="text-[10px] font-bold text-mint-700">
                  {api.formatMoney(receipt.amount)} · {receipt.method === 'online' ? 'Pago en línea' : receipt.method} · {api.formatDateTime(receipt.paid_at)}
                </p>
              </div>
            </div>
          ) : order.payment_status === 'pending' && order.status !== 'cancelled' ? (
            <>
              <p className="text-[11px] font-semibold text-ink-500">
                Método elegido: <span className="font-black text-ink-800">
                  {order.payment_method === 'cash' ? 'Efectivo' : order.payment_method === 'card' ? 'Tarjeta' : 'En línea'}
                </span>
                {order.payment_method === 'online'
                  ? ' · completa el pago para confirmar.'
                  : ' · pagas al recibir tu pedido.'}
              </p>
              {order.payment_method === 'online' && (
                <Button3D
                  variant="naranja"
                  size="sm"
                  fullWidth
                  disabled={busy}
                  onClick={() => void handlePay()}
                  icon={busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
                >
                  {busy ? 'Procesando...' : `Pagar ${api.formatMoney(order.total)} en línea`}
                </Button3D>
              )}
            </>
          ) : null}
        </div>

        {/* QR de recogida */}
        {order.fulfillment === 'pickup' && order.status !== 'cancelled' && order.status !== 'delivered' && (
          <div className="rappi-card p-4 flex flex-col items-center gap-2">
            <QrCode value={pickupQr} size={130} alt="QR de recogida" />
            <p className="text-[10px] font-black text-ink-700">Muestra este QR al recoger tu pedido</p>
            <p className="text-[9px] font-bold text-ink-400">Pedido #{shortId}</p>
          </div>
        )}

        {/* Productos */}
        <div className="rappi-card p-4 flex flex-col gap-2.5">
          <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Productos</p>
          {(order.items ?? []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="text-ink-700">
                <span className="text-brand-600 font-black">{item.quantity}×</span> {item.name}
              </span>
              <span className="text-ink-900 shrink-0">{api.formatMoney(item.line_subtotal + item.line_tax)}</span>
            </div>
          ))}
          <div className="flex flex-col gap-1 pt-2 border-t border-line text-[11px] font-bold text-ink-600">
            <div className="flex justify-between"><span>Subtotal</span><span>{api.formatMoney(order.subtotal)}</span></div>
            <div className="flex justify-between"><span>Impuestos</span><span>{api.formatMoney(order.tax_amount)}</span></div>
            {order.fulfillment === 'delivery' && (
              <div className="flex justify-between"><span>Envío</span><span>{api.formatMoney(order.delivery_fee)}</span></div>
            )}
            <div className="flex justify-between pt-1.5 border-t border-line text-ink-900 font-black text-sm">
              <span>Total</span><span>{api.formatMoney(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Entrega / sucursal */}
        <div className="rappi-card p-4 flex flex-col gap-2 text-[11px] font-bold text-ink-600">
          <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Detalles de entrega</p>
          <span className="flex items-start gap-2">
            {order.fulfillment === 'delivery' ? (
              <Truck className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
            ) : (
              <Store className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
            )}
            {order.fulfillment === 'delivery'
              ? order.address || 'Dirección registrada'
              : `${order.branch_name || 'Sucursal'}${order.branch_address ? ` — ${order.branch_address}` : ''}`}
          </span>
          {order.branch_address && order.fulfillment === 'delivery' && (
            <span className="flex items-start gap-2 text-ink-500">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" /> Recoger en: {order.branch_name} — {order.branch_address}
            </span>
          )}
          <span className="flex items-center gap-2 text-ink-500">
            <Clock className="w-3.5 h-3.5" /> Creado {api.formatDateTime(order.created_at)}
          </span>
          {order.notes && (
            <p className="bg-ink-50 rounded-xl p-2.5 text-[10px] font-semibold text-ink-500">Notas: {order.notes}</p>
          )}
        </div>

        {/* Acciones */}
        {isActive && ['pending', 'confirmed'].includes(order.status) && (
          <Button3D
            variant="outline"
            size="sm"
            fullWidth
            disabled={busy}
            onClick={() => void handleCancel()}
            className="text-rose-600 border-rose-200"
            icon={<XCircle className="w-4 h-4" />}
          >
            Cancelar pedido
          </Button3D>
        )}

        <Link href="/client/shop">
          <Button3D variant="soft" size="sm" fullWidth icon={<ShoppingBag className="w-4 h-4" />}>
            Seguir comprando
          </Button3D>
        </Link>
        <Link href="/client/orders" className="text-center text-[11px] font-black text-ink-400 inline-flex items-center justify-center gap-1">
          Ver todos mis pedidos <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </PullToRefresh>
  );
}

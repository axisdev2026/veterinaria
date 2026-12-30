'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { CustomerOrder, FeedAppointment, PaymentReceipt, ProductRecord } from '@/lib/operations/types';
import {
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Receipt,
  Wallet,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  ArrowRight,
  Clock,
  UserRound,
  Building2,
  Truck,
  Store,
} from 'lucide-react';

type Tab = 'cobros' | 'ventas' | 'comprobantes';
type PayMethod = 'cash' | 'card' | 'transfer' | 'online';

interface CollectTarget {
  kind: 'appointment' | 'order';
  id: string;
  title: string;
  subtitle: string;
  amount: number;
}

const METHOD_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
  online: 'En línea',
};

export default function AdminFinancesPage() {
  const { feed, refreshFeed } = useOperations();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [sales, setSales] = useState<api.SaleRecord[]>([]);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>('cobros');

  const [collectTarget, setCollectTarget] = useState<CollectTarget | null>(null);
  const [collectMethod, setCollectMethod] = useState<PayMethod>('cash');
  const [collecting, setCollecting] = useState(false);

  const [saleProductId, setSaleProductId] = useState('');
  const [saleQty, setSaleQty] = useState('1');
  const [salePayment, setSalePayment] = useState('cash');

  const loadData = useCallback(async () => {
    const [o, p, s, r] = await Promise.allSettled([
      api.fetchAllOrders(),
      api.fetchProducts(),
      api.fetchSales(),
      api.fetchAllPaymentReceipts(),
    ]);
    if (o.status === 'fulfilled') setOrders(o.value);
    if (p.status === 'fulfilled') {
      setProducts(p.value);
      setSaleProductId((prev) => prev || p.value[0]?.id || '');
    }
    if (s.status === 'fulfilled') setSales(s.value);
    if (r.status === 'fulfilled') setReceipts(r.value);
    const failed = [o, p, s, r].find((res) => res.status === 'rejected');
    if (failed && failed.status === 'rejected') {
      setError(
        failed.reason instanceof Error ? failed.reason.message : 'No se pudieron cargar las finanzas.'
      );
    } else {
      setError(null);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3500);
  };

  const completedAppointments = useMemo(
    () => feed.filter((a) => a.status === 'completed'),
    [feed]
  );

  const pendingAppointments = useMemo(
    () =>
      feed.filter(
        (a) =>
          a.status === 'completed' &&
          a.payment_status !== 'paid' &&
          a.payment_status !== 'refunded'
      ),
    [feed]
  );

  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled' && o.payment_status === 'pending'),
    [orders]
  );

  const pendingTotal = useMemo(() => {
    const appt = pendingAppointments.reduce(
      (sum, a) => sum + Number(a.final_cost ?? a.estimated_cost ?? 0),
      0
    );
    const ord = pendingOrders.reduce((sum, o) => sum + Number(o.total ?? 0), 0);
    return appt + ord;
  }, [pendingAppointments, pendingOrders]);

  const todayISO = api.todayLocalISO();
  const collectedToday = useMemo(
    () =>
      receipts
        .filter((r) => r.status === 'paid' && r.paid_at?.slice(0, 10) === todayISO)
        .reduce((sum, r) => sum + Number(r.amount), 0),
    [receipts, todayISO]
  );

  const apptRevenue = useMemo(
    () =>
      completedAppointments.reduce(
        (sum, a) => sum + Number(a.final_cost ?? a.estimated_cost ?? 0),
        0
      ),
    [completedAppointments]
  );
  const salesRevenue = useMemo(
    () => sales.reduce((sum, s) => sum + Number(s.total_amount), 0),
    [sales]
  );

  const selectedProduct = products.find((p) => p.id === saleProductId) ?? null;

  const openCollect = (target: CollectTarget) => {
    setCollectTarget(target);
    setCollectMethod('cash');
  };

  const handleCollect = async () => {
    if (!collectTarget || collecting) return;
    setCollecting(true);
    setError(null);
    try {
      await api.staffCollectPayment(collectTarget.kind, collectTarget.id, collectMethod);
      setCollectTarget(null);
      await Promise.all([refreshFeed(), loadData()]);
      flash(`Cobro registrado · ${collectTarget.title}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el cobro.');
    } finally {
      setCollecting(false);
    }
  };

  const handleRegisterSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const qty = Number(saleQty);
    if (!qty || qty <= 0) {
      setError('Ingresa una cantidad válida.');
      return;
    }
    if (qty > selectedProduct.stock) {
      setError(`Solo hay ${selectedProduct.stock} unidades en inventario.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const subtotal = Number(selectedProduct.price) * qty;
      const tax = selectedProduct.has_tax ? subtotal * (Number(selectedProduct.tax_rate) / 100) : 0;
      await api.createSale({
        branchId: selectedProduct.branch_id,
        productName: selectedProduct.name,
        quantity: qty,
        subtotal,
        taxAmount: tax,
        total: subtotal + tax,
        paymentMethod: salePayment,
      });
      await api.updateProductStock(selectedProduct.id, selectedProduct.stock - qty);
      setSaleQty('1');
      flash('Venta registrada y stock actualizado.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la venta.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-xs font-black uppercase">Cargando caja...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">
            Caja, cobros y ventas
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Caja y cobros
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Cobra citas y pedidos pendientes, registra ventas de mostrador y consulta comprobantes.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/admin/inventory">
            <Button3D variant="outline" size="sm" icon={<Package className="w-4 h-4" />}>
              Inventario
            </Button3D>
          </Link>
          <Button3D
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              void Promise.all([refreshFeed(), loadData()]);
            }}
            disabled={refreshing}
            icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            Actualizar
          </Button3D>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {error}
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl p-3 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> {success}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card3D interactive={false} className="bg-white p-4">
          <Clock className="w-5 h-5 text-amber-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(pendingTotal)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Por cobrar · {pendingAppointments.length + pendingOrders.length} pendiente(s)
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-4">
          <Wallet className="w-5 h-5 text-emerald-400" />
          <p className="text-2xl font-black mt-3">{api.formatMoney(collectedToday)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Cobrado hoy
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <ShoppingCart className="w-5 h-5 text-pawsBlue-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(salesRevenue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Ventas mostrador
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <TrendingUp className="w-5 h-5 text-emerald-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(apptRevenue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Citas completadas · {completedAppointments.length}
          </p>
        </Card3D>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {(
          [
            { id: 'cobros', label: `Cobros pendientes (${pendingAppointments.length + pendingOrders.length})`, icon: Wallet },
            { id: 'ventas', label: 'Ventas de mostrador', icon: ShoppingCart },
            { id: 'comprobantes', label: `Comprobantes (${receipts.length})`, icon: Receipt },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-[11.5px] font-black transition ${
                tab === t.id
                  ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'cobros' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card3D interactive={false} className="bg-white p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-amber-500" /> Citas por cobrar
                </h2>
                <p className="text-[10.5px] font-semibold text-slate-500">
                  Citas completadas con pago pendiente.
                </p>
              </div>
              <Badge3D variant="amber" className="text-[9px]">
                {pendingAppointments.length}
              </Badge3D>
            </div>
            {pendingAppointments.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-8">
                No hay citas completadas por cobrar.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {pendingAppointments.map((a) => (
                  <PendingAppointmentRow
                    key={a.id}
                    appointment={a}
                    onCollect={() =>
                      openCollect({
                        kind: 'appointment',
                        id: a.id,
                        title: `Cita de ${a.pet_name ?? 'mascota'}`,
                        subtitle: `${a.owner_name ?? 'Cliente'} · ${api.formatDateTime(a.scheduled_date)}`,
                        amount: Number(a.final_cost ?? a.estimated_cost ?? 0),
                      })
                    }
                  />
                ))}
              </div>
            )}
          </Card3D>

          <Card3D interactive={false} className="bg-white p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-pawsBlue-500" /> Pedidos de tienda por cobrar
                </h2>
                <p className="text-[10.5px] font-semibold text-slate-500">
                  Pedidos activos con pago pendiente.
                </p>
              </div>
              <Badge3D variant="amber" className="text-[9px]">
                {pendingOrders.length}
              </Badge3D>
            </div>
            {pendingOrders.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-8">
                No hay pedidos pendientes de pago.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {pendingOrders.map((o) => {
                  const isDelivery = o.fulfillment === 'delivery';
                  return (
                    <div
                      key={o.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate">
                          {o.client_name || 'Cliente'} · #{o.id.slice(0, 8).toUpperCase()}
                        </p>
                        <p className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                          {isDelivery ? <Truck className="w-3.5 h-3.5" /> : <Store className="w-3.5 h-3.5" />}
                          {o.branch_name || 'Sucursal'}
                          <span>·</span>
                          <span>{api.formatDateTime(o.created_at)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <p className="text-sm font-black text-slate-900">{api.formatMoney(o.total)}</p>
                        <Button3D
                          variant="green"
                          size="sm"
                          onClick={() =>
                            openCollect({
                              kind: 'order',
                              id: o.id,
                              title: `Pedido #${o.id.slice(0, 8).toUpperCase()}`,
                              subtitle: o.client_name || 'Cliente',
                              amount: Number(o.total),
                            })
                          }
                        >
                          Cobrar
                        </Button3D>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card3D>
        </div>
      )}

      {tab === 'ventas' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          <Card3D interactive={false} className="lg:col-span-2 bg-white p-5 flex flex-col gap-3 h-fit">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-pawsBlue-500" /> Registrar venta de mostrador
            </h2>
            <form onSubmit={handleRegisterSale} className="flex flex-col gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Producto
                </label>
                <select
                  value={saleProductId}
                  onChange={(e) => setSaleProductId(e.target.value)}
                  className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
                >
                  {products.length === 0 && <option value="">Sin productos activos</option>}
                  {products.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                      {p.name} — {api.formatMoney(Number(p.price))} (stock {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input3D
                  label="Cantidad"
                  type="number"
                  min="1"
                  value={saleQty}
                  onChange={(e) => setSaleQty(e.target.value)}
                />
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Pago
                  </label>
                  <select
                    value={salePayment}
                    onChange={(e) => setSalePayment(e.target.value)}
                    className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
                  >
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                    <option value="transfer">Transferencia</option>
                  </select>
                </div>
              </div>
              {selectedProduct && Number(saleQty) > 0 && (
                <div className="bg-pawsBlue-50 border border-pawsBlue-100 rounded-2xl p-3 text-xs font-black text-pawsBlue-700 flex items-center justify-between">
                  <span>Total con IVA</span>
                  <span>
                    {api.formatMoney(
                      Number(selectedProduct.price) *
                        Number(saleQty || 0) *
                        (1 + (selectedProduct.has_tax ? Number(selectedProduct.tax_rate) / 100 : 0))
                    )}
                  </span>
                </div>
              )}
              <Button3D
                type="submit"
                variant="blue"
                size="sm"
                disabled={saving || !selectedProduct || selectedProduct.stock <= 0}
                icon={<CheckCircle2 className="w-4 h-4" />}
              >
                {saving ? 'Guardando...' : 'Registrar venta'}
              </Button3D>
              {selectedProduct && selectedProduct.stock < 5 && (
                <p className="text-[10px] font-bold text-amber-600">
                  Quedan {selectedProduct.stock} unidades de este producto.
                </p>
              )}
            </form>
          </Card3D>

          <Card3D interactive={false} className="lg:col-span-3 bg-white p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-pawsBlue-500" /> Historial de ventas ({sales.length})
              </h2>
              <Link href="/admin/inventory" className="text-[10.5px] font-black text-pawsBlue-600 inline-flex items-center gap-1">
                Inventario <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {sales.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-10">
                Aún no hay ventas registradas.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <th className="py-2 pr-3">Fecha</th>
                      <th className="py-2 pr-3">Detalle</th>
                      <th className="py-2 pr-3">Pago</th>
                      <th className="py-2 pr-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((s) => (
                      <tr key={s.id} className="border-b border-slate-50 text-xs">
                        <td className="py-3 pr-3 font-bold text-slate-600 whitespace-nowrap">
                          {api.formatDateTime(s.created_at)}
                        </td>
                        <td className="py-3 pr-3 font-black text-slate-900">{s.notes || 'Venta'}</td>
                        <td className="py-3 pr-3 text-slate-600 font-bold capitalize">
                          {s.payment_method}
                        </td>
                        <td className="py-3 pl-3 font-black text-emerald-600 text-right whitespace-nowrap">
                          {api.formatMoney(Number(s.total_amount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card3D>
        </div>
      )}

      {tab === 'comprobantes' && (
        <Card3D interactive={false} className="bg-white p-5 flex flex-col gap-3">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-pawsBlue-500" /> Comprobantes recientes
          </h2>
          {receipts.length === 0 ? (
            <p className="text-xs font-bold text-slate-500 text-center py-10">
              Aún no hay pagos registrados. Los cobros en caja y pagos en línea aparecerán aquí.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="py-2 pr-3">Fecha</th>
                    <th className="py-2 pr-3">Cliente</th>
                    <th className="py-2 pr-3">Concepto</th>
                    <th className="py-2 pr-3">Método</th>
                    <th className="py-2 pr-3">Referencia</th>
                    <th className="py-2 pr-3 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50 text-xs">
                      <td className="py-3 pr-3 font-bold text-slate-600 whitespace-nowrap">
                        {api.formatDateTime(r.paid_at)}
                      </td>
                      <td className="py-3 pr-3 font-black text-slate-900">
                        {r.client_name || 'Cliente'}
                      </td>
                      <td className="py-3 pr-3 font-bold text-slate-600">{r.concept}</td>
                      <td className="py-3 pr-3 font-bold text-slate-600 capitalize">
                        {METHOD_LABELS[r.method] ?? r.method}
                      </td>
                      <td className="py-3 pr-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                        {r.reference}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <span
                          className={`font-black ${
                            r.status === 'paid' ? 'text-emerald-600' : 'text-slate-400 line-through'
                          }`}
                        >
                          {api.formatMoney(Number(r.amount))}
                        </span>
                        {r.status === 'refunded' && (
                          <span className="ml-2 text-[9px] font-black uppercase text-slate-400">
                            Reembolsado
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card3D>
      )}

      {/* Modal de cobro */}
      {collectTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
                  Registrar cobro
                </p>
                <h3 className="text-lg font-black text-slate-900">{collectTarget.title}</h3>
                <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5 mt-0.5">
                  <UserRound className="w-3.5 h-3.5" /> {collectTarget.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCollectTarget(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-900 text-white p-4 text-center">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Monto a cobrar</p>
              <p className="text-3xl font-black mt-1">{api.formatMoney(collectTarget.amount)}</p>
            </div>

            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                Método de pago
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'cash', label: 'Efectivo', icon: Banknote },
                    { id: 'card', label: 'Tarjeta', icon: CreditCard },
                    { id: 'transfer', label: 'Transferencia', icon: Smartphone },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = collectMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCollectMethod(m.id)}
                      className={`rounded-2xl border-2 p-3 flex flex-col items-center gap-1.5 text-[10.5px] font-black transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" /> {m.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button3D variant="outline" size="sm" onClick={() => setCollectTarget(null)}>
                Cancelar
              </Button3D>
              <Button3D
                variant="green"
                size="sm"
                disabled={collecting}
                onClick={() => void handleCollect()}
                icon={collecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              >
                {collecting ? 'Registrando...' : 'Confirmar cobro'}
              </Button3D>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PendingAppointmentRow({
  appointment,
  onCollect,
}: {
  appointment: FeedAppointment;
  onCollect: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-black text-slate-900 truncate">
          {appointment.pet_name ?? 'Mascota'} · {appointment.owner_name ?? 'Cliente'}
        </p>
        <p className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
          <Building2 className="w-3.5 h-3.5" />
          {appointment.service_summary || 'Servicio'}
          <span>·</span>
          <span>{api.formatDateLong(appointment.scheduled_date)}</span>
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <p className="text-sm font-black text-slate-900">
          {api.formatMoney(appointment.final_cost ?? appointment.estimated_cost)}
        </p>
        <Button3D variant="green" size="sm" onClick={onCollect}>
          Cobrar
        </Button3D>
      </div>
    </div>
  );
}

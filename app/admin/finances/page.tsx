'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { ProductRecord } from '@/lib/operations/types';
import {
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Plus,
  RefreshCw,
  X,
  Receipt,
} from 'lucide-react';

export default function AdminFinancesPage() {
  const { feed, profile, branches, refreshFeed } = useOperations();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [sales, setSales] = useState<api.SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<'resumen' | 'inventario' | 'ventas'>('resumen');

  const [saleProductId, setSaleProductId] = useState('');
  const [saleQty, setSaleQty] = useState('1');
  const [salePayment, setSalePayment] = useState('cash');

  const [showProductForm, setShowProductForm] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Alimentos');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCost, setProdCost] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodBranchId, setProdBranchId] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([api.fetchProducts(), api.fetchSales()]);
      setProducts(p);
      setSales(s);
      setError(null);
      if (!saleProductId && p.length > 0) setSaleProductId(p[0].id);
      if (!prodBranchId && branches.length > 0) setProdBranchId(branches[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las finanzas.');
    } finally {
      setLoading(false);
    }
  }, [saleProductId, prodBranchId, branches]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (branches.length > 0 && !prodBranchId) setProdBranchId(branches[0].id);
  }, [branches, prodBranchId]);

  const completedAppointments = useMemo(
    () => feed.filter((a) => a.status === 'completed'),
    [feed]
  );

  const apptRevenue = useMemo(
    () => completedAppointments.reduce((sum, a) => sum + Number(a.final_cost ?? a.estimated_cost ?? 0), 0),
    [completedAppointments]
  );
  const salesRevenue = useMemo(
    () => sales.reduce((sum, s) => sum + Number(s.total_amount), 0),
    [sales]
  );
  const inventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + Number(p.price) * p.stock, 0),
    [products]
  );
  const lowStock = products.filter((p) => p.stock < 5);

  const selectedProduct = products.find((p) => p.id === saleProductId) ?? null;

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
    setSuccess(null);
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
      setSuccess('Venta registrada y stock actualizado.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la venta.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodPrice || !prodBranchId) {
      setError('Nombre, precio y sucursal son obligatorios.');
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await api.createProduct({
        branchId: prodBranchId,
        name: prodName.trim(),
        description: null,
        category: prodCategory.trim() || 'General',
        price: Number(prodPrice),
        costPrice: prodCost ? Number(prodCost) : null,
        stock: prodStock ? Number(prodStock) : 0,
      });
      setProdName('');
      setProdPrice('');
      setProdCost('');
      setProdStock('');
      setShowProductForm(false);
      setSuccess('Producto agregado al inventario.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el producto.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-xs font-black uppercase">Cargando finanzas...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Datos reales de operación</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Ventas & Gastos</h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            Ingresos por citas completadas, ventas de mostrador e inventario.
          </p>
        </div>
        <Button3D
          variant="outline"
          size="sm"
          onClick={() => {
            void loadData();
            void refreshFeed();
          }}
          icon={<RefreshCw className="w-4 h-4" />}
        >
          Actualizar
        </Button3D>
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
        <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-4">
          <DollarSign className="w-5 h-5 text-emerald-400" />
          <p className="text-2xl font-black mt-3">{api.formatMoney(apptRevenue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Citas completadas</p>
        </Card3D>
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4">
          <ShoppingCart className="w-5 h-5 text-pawsBlue-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(salesRevenue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Ventas mostrador</p>
        </Card3D>
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4">
          <Package className="w-5 h-5 text-amber-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(inventoryValue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Valor inventario</p>
        </Card3D>
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-4">
          <TrendingUp className="w-5 h-5 text-rose-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{completedAppointments.length}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">Citas completadas</p>
        </Card3D>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {(['resumen', 'inventario', 'ventas'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-[11px] font-black border-2 capitalize transition ${
              tab === t ? 'bg-pawsBlue-500 text-white border-pawsBlue-500' : 'bg-white text-slate-600 border-slate-100'
            }`}
          >
            {t === 'resumen' ? 'Resumen' : t === 'inventario' ? 'Inventario' : 'Ventas'}
          </button>
        ))}
      </div>

      {tab === 'resumen' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
              <Receipt className="w-4 h-4 text-pawsBlue-500" /> Citas completadas ({completedAppointments.length})
            </h2>
            {completedAppointments.length === 0 ? (
              <p className="text-xs font-bold text-slate-500 text-center py-6">
                Aún no hay citas completadas. Cuando el veterinario cierre una consulta aparecerá aquí.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {completedAppointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <div className="min-w-0">
                      <p className="text-xs font-black text-slate-900 truncate">{a.pet_name} · {a.service_summary}</p>
                      <p className="text-[10px] font-bold text-slate-500">
                        {api.formatDateLong(a.scheduled_date)} · {a.owner_name} · {a.payment_method}
                      </p>
                    </div>
                    <span className="text-xs font-black text-emerald-600 shrink-0">
                      {api.formatMoney(a.final_cost ?? a.estimated_cost)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card3D>

          <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
              <ShoppingCart className="w-4 h-4 text-pawsBlue-500" /> Registrar venta de mostrador
            </h2>
            <form onSubmit={handleRegisterSale} className="flex flex-col gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Producto</label>
                <select
                  value={saleProductId}
                  onChange={(e) => setSaleProductId(e.target.value)}
                  className="w-full mt-1 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-bold text-slate-800"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                      {p.name} — {api.formatMoney(Number(p.price))} (stock {p.stock})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input3D label="Cantidad" type="number" min="1" value={saleQty} onChange={(e) => setSaleQty(e.target.value)} />
                <div>
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pago</label>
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
              {selectedProduct && (
                <div className="bg-pawsBlue-50 border border-pawsBlue-100 rounded-2xl p-3 text-xs font-black text-pawsBlue-700 flex items-center justify-between">
                  <span>Total con IVA</span>
                  <span>
                    {api.formatMoney(
                      Number(selectedProduct.price) * Number(saleQty || 0) *
                        (1 + (selectedProduct.has_tax ? Number(selectedProduct.tax_rate) / 100 : 0))
                    )}
                  </span>
                </div>
              )}
              <Button3D type="submit" variant="blue" size="sm" disabled={saving} icon={<CheckCircle2 className="w-4 h-4" />}>
                {saving ? 'Guardando...' : 'Registrar venta'}
              </Button3D>
            </form>
          </Card3D>
        </div>
      )}

      {tab === 'inventario' && (
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4 gap-2">
            <div>
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-pawsBlue-500" /> Inventario ({products.length})
              </h2>
              {lowStock.length > 0 && (
                <p className="text-[10px] font-bold text-amber-600 mt-1">
                  {lowStock.length} producto(s) con stock bajo (menos de 5 unidades).
                </p>
              )}
            </div>
            <Button3D variant="blue" size="sm" onClick={() => setShowProductForm(!showProductForm)} icon={<Plus className="w-4 h-4" />}>
              Nuevo producto
            </Button3D>
          </div>

          {showProductForm && (
            <form onSubmit={handleCreateProduct} className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-100">
              <Input3D label="Nombre *" value={prodName} onChange={(e) => setProdName(e.target.value)} />
              <Input3D label="Categoría" value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} />
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Sucursal</label>
                <select
                  value={prodBranchId}
                  onChange={(e) => setProdBranchId(e.target.value)}
                  className="w-full mt-1 rounded-2xl border border-slate-200 bg-white p-3 text-xs font-bold text-slate-800"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <Input3D label="Precio venta *" type="number" step="0.01" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} />
              <Input3D label="Costo" type="number" step="0.01" value={prodCost} onChange={(e) => setProdCost(e.target.value)} />
              <Input3D label="Stock inicial" type="number" value={prodStock} onChange={(e) => setProdStock(e.target.value)} />
              <div className="md:col-span-3 flex justify-end gap-2">
                <Button3D type="button" variant="outline" size="sm" onClick={() => setShowProductForm(false)} icon={<X className="w-4 h-4" />}>Cancelar</Button3D>
                <Button3D type="submit" variant="blue" size="sm" disabled={saving}>Guardar producto</Button3D>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <th className="py-2 pr-3">Producto</th>
                  <th className="py-2 pr-3">Categoría</th>
                  <th className="py-2 pr-3">Precio</th>
                  <th className="py-2 pr-3">Costo</th>
                  <th className="py-2 pr-3">Stock</th>
                  <th className="py-2 pr-3">Valor</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-slate-50 text-xs">
                    <td className="py-3 pr-3 font-black text-slate-900">{p.name}</td>
                    <td className="py-3 pr-3"><Badge3D variant="slate" className="text-[9px]">{p.category}</Badge3D></td>
                    <td className="py-3 pr-3 font-bold text-slate-600">{api.formatMoney(Number(p.price))}</td>
                    <td className="py-3 pr-3 font-bold text-slate-500">{p.cost_price ? api.formatMoney(Number(p.cost_price)) : '—'}</td>
                    <td className="py-3 pr-3">
                      <span className={`font-black ${p.stock < 5 ? 'text-rose-600' : 'text-slate-800'}`}>{p.stock}</span>
                    </td>
                    <td className="py-3 pr-3 font-black text-slate-800">{api.formatMoney(Number(p.price) * p.stock)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card3D>
      )}

      {tab === 'ventas' && (
        <Card3D interactive={false} className="bg-white border-2 border-slate-100 p-5">
          <h2 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
            <ShoppingCart className="w-4 h-4 text-pawsBlue-500" /> Historial de ventas ({sales.length})
          </h2>
          {sales.length === 0 ? (
            <p className="text-xs font-bold text-slate-500 text-center py-8">
              Aún no hay ventas registradas. Usa el formulario de venta en Resumen.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="py-2 pr-3">Fecha</th>
                    <th className="py-2 pr-3">Detalle</th>
                    <th className="py-2 pr-3">Pago</th>
                    <th className="py-2 pr-3">Subtotal</th>
                    <th className="py-2 pr-3">IVA</th>
                    <th className="py-2 pr-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {sales.map((s) => (
                    <tr key={s.id} className="border-b border-slate-50 text-xs">
                      <td className="py-3 pr-3 font-bold text-slate-600 whitespace-nowrap">{api.formatDateTime(s.created_at)}</td>
                      <td className="py-3 pr-3 font-black text-slate-900">{s.notes || 'Venta'}</td>
                      <td className="py-3 pr-3 text-slate-600 font-bold capitalize">{s.payment_method}</td>
                      <td className="py-3 pr-3 text-slate-600">{api.formatMoney(Number(s.subtotal))}</td>
                      <td className="py-3 pr-3 text-slate-600">{api.formatMoney(Number(s.tax_amount))}</td>
                      <td className="py-3 pr-3 font-black text-emerald-600">{api.formatMoney(Number(s.total_amount))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card3D>
      )}
    </div>
  );
}

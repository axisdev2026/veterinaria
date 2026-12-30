'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import type { ProductRecord } from '@/lib/operations/types';
import {
  Package,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Minus,
  Pencil,
  Power,
  TriangleAlert,
  Building2,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';

const LOW_STOCK_THRESHOLD = 5;

export default function AdminInventoryPage() {
  const { branches, profile } = useOperations();
  const canEdit = ['admin', 'manager'].includes(profile?.role ?? '');

  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'inactive'>('all');

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editProduct, setEditProduct] = useState<ProductRecord | null>(null);

  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Alimentos');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCost, setProdCost] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodBranchId, setProdBranchId] = useState('');
  const [prodDescription, setProdDescription] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await api.fetchProducts(true);
      setProducts(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el inventario.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!prodBranchId && branches.length > 0) setProdBranchId(branches[0].id);
  }, [branches, prodBranchId]);

  const branchMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))).sort(),
    [products]
  );

  const lowStock = useMemo(
    () => products.filter((p) => p.is_active && p.stock < LOW_STOCK_THRESHOLD),
    [products]
  );
  const inventoryValue = useMemo(
    () => products.reduce((sum, p) => sum + Number(p.price) * p.stock, 0),
    [products]
  );
  const inventoryCost = useMemo(
    () => products.reduce((sum, p) => sum + Number(p.cost_price ?? 0) * p.stock, 0),
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (branchFilter && p.branch_id !== branchFilter) return false;
        if (filter === 'low' && (!p.is_active || p.stock >= LOW_STOCK_THRESHOLD)) return false;
        if (filter === 'inactive' && p.is_active) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.description ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
        if (a.stock !== b.stock) return a.stock - b.stock;
        return a.name.localeCompare(b.name);
      });
  }, [products, branchFilter, filter, search]);

  const flash = (msg: string) => {
    setSuccess(msg);
    setError(null);
    setTimeout(() => setSuccess(null), 3000);
  };

  const adjustStock = async (product: ProductRecord, delta: number) => {
    if (!canEdit || busyId) return;
    const next = Math.max(0, product.stock + delta);
    if (next === product.stock) return;
    setBusyId(product.id);
    setError(null);
    const previous = product.stock;
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stock: next } : p)));
    try {
      await api.updateProduct(product.id, { stock: next });
      flash(`Stock de ${product.name} actualizado a ${next}.`);
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: previous } : p))
      );
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el stock.');
    } finally {
      setBusyId(null);
    }
  };

  const toggleActive = async (product: ProductRecord) => {
    if (!canEdit) return;
    setBusyId(product.id);
    setError(null);
    try {
      await api.updateProduct(product.id, { is_active: !product.is_active });
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, is_active: !p.is_active } : p))
      );
      flash(product.is_active ? `${product.name} oculto de la tienda.` : `${product.name} visible en la tienda.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el producto.');
    } finally {
      setBusyId(null);
    }
  };

  const openCreate = () => {
    setEditProduct(null);
    setProdName('');
    setProdCategory('Alimentos');
    setProdPrice('');
    setProdCost('');
    setProdStock('');
    setProdDescription('');
    if (branches.length > 0 && !prodBranchId) setProdBranchId(branches[0].id);
    setShowForm(true);
  };

  const openEdit = (product: ProductRecord) => {
    setEditProduct(product);
    setProdName(product.name);
    setProdCategory(product.category);
    setProdPrice(String(product.price));
    setProdCost(product.cost_price != null ? String(product.cost_price) : '');
    setProdStock(String(product.stock));
    setProdDescription(product.description ?? '');
    setProdBranchId(product.branch_id);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    if (!prodName.trim() || !prodPrice || !prodBranchId) {
      setError('Nombre, precio y sucursal son obligatorios.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editProduct) {
        await api.updateProduct(editProduct.id, {
          name: prodName.trim(),
          category: prodCategory.trim() || 'General',
          price: Number(prodPrice),
          cost_price: prodCost ? Number(prodCost) : null,
          stock: prodStock ? Math.max(0, Number(prodStock)) : editProduct.stock,
          description: prodDescription.trim() || null,
        });
        flash(`${prodName.trim()} actualizado.`);
      } else {
        await api.createProduct({
          branchId: prodBranchId,
          name: prodName.trim(),
          description: prodDescription.trim() || null,
          category: prodCategory.trim() || 'General',
          price: Number(prodPrice),
          costPrice: prodCost ? Number(prodCost) : null,
          stock: prodStock ? Math.max(0, Number(prodStock)) : 0,
        });
        flash(`${prodName.trim()} agregado al inventario.`);
      }
      setShowForm(false);
      setEditProduct(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-400">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-xs font-black uppercase">Cargando inventario...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-pawsBlue-600">
            Tienda Vet3D e inventario
          </p>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Inventario y tienda
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-semibold mt-1">
            Stock por sucursal, alertas de reposición y productos visibles para los clientes.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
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
          {canEdit && (
            <Button3D variant="blue" size="sm" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
              Nuevo producto
            </Button3D>
          )}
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
          <Package className="w-5 h-5 text-pawsBlue-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{products.length}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Productos registrados
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <TriangleAlert className="w-5 h-5 text-rose-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{lowStock.length}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Con stock bajo (&lt; {LOW_STOCK_THRESHOLD})
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-white p-4">
          <ShoppingBag className="w-5 h-5 text-emerald-500" />
          <p className="text-2xl font-black text-slate-900 mt-3">{api.formatMoney(inventoryValue)}</p>
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mt-0.5">
            Valor a precio de venta
          </p>
        </Card3D>
        <Card3D interactive={false} className="bg-slate-900 text-white border-0 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Valor a costo
          </p>
          <p className="text-2xl font-black mt-3">{api.formatMoney(inventoryCost)}</p>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5">{categories.length} categoría(s)</p>
        </Card3D>
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4 flex flex-col gap-2">
          <p className="text-xs font-black text-amber-800 flex items-center gap-2">
            <TriangleAlert className="w-4 h-4" /> Reponer pronto
          </p>
          <div className="flex flex-wrap gap-2">
            {lowStock.slice(0, 8).map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-white border border-amber-200 px-3 py-1.5 text-[10.5px] font-black text-amber-800"
              >
                {p.name} · {p.stock} uds
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filtros */}
      <Card3D interactive={false} className="bg-white p-4 flex flex-col gap-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto, categoría..."
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-pawsBlue-400 focus:bg-white"
            />
          </div>
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 outline-none focus:border-pawsBlue-400 focus:bg-white"
          >
            <option value="">Todas las sucursales</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 flex-wrap">
          {(
            [
              { id: 'all', label: `Todos (${products.length})` },
              {
                id: 'low',
                label: `Stock bajo (${lowStock.length})`,
              },
              {
                id: 'inactive',
                label: `Ocultos (${products.filter((p) => !p.is_active).length})`,
              },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`rounded-full border px-3.5 py-2 text-[11px] font-black transition ${
                filter === opt.id
                  ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </Card3D>

      {/* Lista */}
      {visible.length === 0 ? (
        <Card3D interactive={false} className="bg-white text-center py-12">
          <Package className="w-9 h-9 mx-auto text-slate-300" />
          <p className="text-sm font-black text-slate-700 mt-2">Sin productos que coincidan</p>
          <p className="text-[11px] font-semibold text-slate-400 mt-1">
            Ajusta los filtros o agrega un producto nuevo.
          </p>
        </Card3D>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((p) => {
            const branch = branchMap.get(p.branch_id);
            const low = p.is_active && p.stock < LOW_STOCK_THRESHOLD;
            const busy = busyId === p.id;
            return (
              <Card3D key={p.id} interactive={false} className={`bg-white p-4 flex flex-col gap-3 ${!p.is_active ? 'opacity-70' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-black text-slate-900 truncate">{p.name}</p>
                      <Badge3D variant="slate" className="text-[9px]">
                        {p.category}
                      </Badge3D>
                      {!p.is_active && (
                        <Badge3D variant="slate" className="text-[9px]">
                          Oculto en tienda
                        </Badge3D>
                      )}
                      {low && (
                        <Badge3D variant="amber" className="text-[9px]">
                          Stock bajo
                        </Badge3D>
                      )}
                    </div>
                    <p className="text-[10.5px] font-bold text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                      <Building2 className="w-3 h-3" /> {branch?.name ?? 'Sucursal'}
                      <span>·</span>
                      <span>Venta {api.formatMoney(Number(p.price))}</span>
                      {p.cost_price != null && (
                        <>
                          <span>·</span>
                          <span>Costo {api.formatMoney(Number(p.cost_price))}</span>
                        </>
                      )}
                    </p>
                    {p.description && (
                      <p className="text-[10.5px] font-semibold text-slate-400 mt-1 line-clamp-2">
                        {p.description}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className={`text-2xl font-black leading-none ${low ? 'text-rose-600' : 'text-slate-900'}`}>
                      {p.stock}
                    </p>
                    <p className="text-[9px] font-black uppercase tracking-wider text-slate-400 mt-1">
                      unidades
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100">
                  {canEdit ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busy || p.stock <= 0}
                        onClick={() => void adjustStock(p, -1)}
                        className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 disabled:opacity-40"
                        title="Quitar 1"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void adjustStock(p, 10)}
                        className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-[10.5px] font-black text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void adjustStock(p, 1)}
                        className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-600 flex items-center justify-center hover:bg-slate-50 disabled:opacity-40"
                        title="Agregar 1"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <Button3D
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => openEdit(p)}
                        icon={<Pencil className="w-3.5 h-3.5" />}
                      >
                        Editar
                      </Button3D>
                      <Button3D
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => void toggleActive(p)}
                        icon={<Power className="w-3.5 h-3.5" />}
                        className={p.is_active ? 'text-rose-600 border-rose-200' : 'text-emerald-600 border-emerald-200'}
                      >
                        {p.is_active ? 'Ocultar' : 'Publicar'}
                      </Button3D>
                    </div>
                  ) : (
                    <span className="text-[10px] font-bold text-slate-400">Solo lectura</span>
                  )}
                  {busy && <Loader2 className="w-4 h-4 animate-spin text-pawsBlue-500" />}
                </div>
              </Card3D>
            );
          })}
        </div>
      )}

      <Link
        href="/admin/finances"
        className="rappi-card p-4 flex items-center justify-between gap-2 hover:border-pawsBlue-200"
      >
        <span className="text-xs font-black text-slate-700 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-pawsBlue-500" /> Registrar venta de mostrador o revisar cobros
        </span>
        <ArrowRight className="w-4 h-4 text-slate-400" />
      </Link>

      {/* Modal crear/editar */}
      {showForm && canEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 flex flex-col gap-3 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-600">Catálogo de tienda</p>
                <h3 className="text-lg font-black text-slate-900">
                  {editProduct ? 'Editar producto' : 'Nuevo producto'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditProduct(null);
                }}
                className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <Input3D
              label="Nombre *"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              placeholder="Ej. Alimento premium 3 kg"
            />
            <div className="grid grid-cols-2 gap-3">
              <Input3D
                label="Categoría"
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value)}
                placeholder="Alimentos"
              />
              {!editProduct ? (
                <div>
                  <label className="text-[11px] font-bold text-ink-muted block mb-1.5">Sucursal</label>
                  <select
                    value={prodBranchId}
                    onChange={(e) => setProdBranchId(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white p-3 text-xs font-bold text-slate-800"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <Input3D
                  label="Stock"
                  type="number"
                  min="0"
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input3D
                label="Precio venta *"
                type="number"
                step="0.01"
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
              />
              <Input3D
                label="Costo"
                type="number"
                step="0.01"
                value={prodCost}
                onChange={(e) => setProdCost(e.target.value)}
              />
            </div>
            {!editProduct && (
              <Input3D
                label="Stock inicial"
                type="number"
                min="0"
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
              />
            )}
            <div>
              <label className="text-[11px] font-bold text-ink-muted block mb-1.5">
                Descripción (visible en la tienda)
              </label>
              <textarea
                value={prodDescription}
                onChange={(e) => setProdDescription(e.target.value)}
                rows={3}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800 outline-none focus:border-pawsBlue-400 focus:bg-white resize-none"
                placeholder="Presentación, beneficios, indicaciones..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button3D
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  setEditProduct(null);
                }}
              >
                Cancelar
              </Button3D>
              <Button3D type="submit" variant="blue" size="sm" disabled={saving}>
                {saving ? 'Guardando...' : editProduct ? 'Guardar cambios' : 'Agregar producto'}
              </Button3D>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button3D, Input3D } from '@/components/ui/client';
import { BottomSheet } from '@/components/ui/client/BottomSheet';
import { useToast } from '@/components/ui/client/Toast';
import { PullToRefresh } from '@/components/ui/client/PullToRefresh';
import { useOperations } from '@/lib/operations/OperationsContext';
import * as api from '@/lib/operations/api';
import { hapticSuccess } from '@/lib/native/haptics';
import type { ProductRecord, SavedAddress } from '@/lib/operations/types';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  Package,
  Store,
  Truck,
  Banknote,
  CreditCard,
  Wallet,
  MapPin,
  Bookmark,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';

export default function ClientShopPage() {
  const router = useRouter();
  const toast = useToast();
  const { profile } = useOperations();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [branchId, setBranchId] = useState<string>('');
  const [showCart, setShowCart] = useState(false);
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'online'>('cash');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [manualAddress, setManualAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    try {
      const [data, addrs] = await Promise.all([
        api.fetchProducts(),
        api.fetchSavedAddresses().catch(() => [] as SavedAddress[]),
      ]);
      setProducts(data);
      setAddresses(addrs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la tienda.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find((a) => a.is_default) ?? addresses[0];
      setSelectedAddressId(def.id);
    }
  }, [addresses, selectedAddressId]);

  const branchGroups = useMemo(() => {
    const map = new Map<string, { id: string; name: string; address: string; deliveryFee: number; count: number }>();
    products.forEach((p) => {
      const existing = map.get(p.branch_id);
      if (existing) existing.count += 1;
      else map.set(p.branch_id, { id: p.branch_id, name: 'Sucursal', address: '', deliveryFee: 0, count: 1 });
    });
    return Array.from(map.values());
  }, [products]);

  const { branches } = useOperations();

  const branchOptions = useMemo(
    () =>
      branchGroups.map((g) => {
        const b = branches.find((item) => item.id === g.id);
        return {
          id: g.id,
          name: b?.name ?? g.name,
          address: b?.address ?? '',
          deliveryFee: Number(b?.delivery_fee ?? 0),
          count: g.count,
        };
      }),
    [branchGroups, branches]
  );

  useEffect(() => {
    if (!branchId && branchOptions.length > 0) setBranchId(branchOptions[0].id);
  }, [branchId, branchOptions]);

  const selectedBranch = branchOptions.find((b) => b.id === branchId) ?? null;

  const branchProducts = useMemo(
    () => products.filter((p) => p.branch_id === branchId),
    [products, branchId]
  );

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(branchProducts.map((p) => p.category)))],
    [branchProducts]
  );

  useEffect(() => {
    if (!categories.includes(category)) setCategory('Todos');
  }, [categories, category]);

  const filtered = branchProducts.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'Todos' || p.category === category;
    return matchesSearch && matchesCategory;
  });

  const cartItems = branchProducts
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({ product: p, qty: cart[p.id] }));
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.product.price) * item.qty, 0);
  const taxes = cartItems.reduce(
    (sum, item) =>
      sum +
      (item.product.has_tax
        ? Number(item.product.price) * item.qty * (Number(item.product.tax_rate) / 100)
        : 0),
    0
  );
  const deliveryFee = fulfillment === 'delivery' ? Number(selectedBranch?.deliveryFee ?? 0) : 0;
  const cartTotal = Math.round((subtotal + taxes + deliveryFee) * 100) / 100;

  const addToCart = (id: string) => {
    const prod = branchProducts.find((p) => p.id === id);
    if (!prod) return;
    const nextQty = (cart[id] ?? 0) + 1;
    if (nextQty > prod.stock) {
      toast.error('Sin inventario suficiente', `Solo quedan ${prod.stock} piezas de ${prod.name}.`);
      return;
    }
    setCart((prev) => ({ ...prev, [id]: nextQty }));
  };

  const removeFromCart = (id: string) =>
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] ?? 0) <= 1) delete next[id];
      else next[id] = next[id] - 1;
      return next;
    });

  const selectBranch = (id: string) => {
    if (id === branchId) return;
    if (cartCount > 0) {
      setCart({});
      toast.info('Carrito reiniciado', 'Los productos se agrupan por sucursal.');
    }
    setBranchId(id);
  };

  const confirmOrder = async () => {
    if (!branchId || cartItems.length === 0 || submitting) return;
    setFormError(null);
    const selectedAddress = addresses.find((a) => a.id === selectedAddressId);
    const deliveryAddress =
      fulfillment === 'delivery'
        ? selectedAddress?.address || manualAddress.trim() || profile?.address || ''
        : null;
    if (fulfillment === 'delivery' && !deliveryAddress) {
      setFormError('Selecciona o escribe la dirección de entrega.');
      return;
    }
    setSubmitting(true);
    try {
      const orderId = await api.createStoreOrder({
        branchId,
        items: cartItems.map((i) => ({ product_id: i.product.id, quantity: i.qty })),
        fulfillment,
        paymentMethod,
        address: deliveryAddress,
        lat: fulfillment === 'delivery' ? selectedAddress?.lat ?? profile?.lat ?? null : null,
        lng: fulfillment === 'delivery' ? selectedAddress?.lng ?? profile?.lng ?? null : null,
        notes: notes.trim() || null,
      });
      await hapticSuccess();
      toast.success('Pedido confirmado', paymentMethod === 'online' ? 'Pago registrado y en preparación.' : 'Te avisaremos cuando esté listo.');
      setCart({});
      setShowCart(false);
      setNotes('');
      setFulfillment('pickup');
      router.push(`/client/orders/${orderId}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear el pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PullToRefresh onRefresh={load}>
      <div className="flex flex-col gap-4 pb-4">
        {/* Header tienda estilo Rappi */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500">Tienda Paws</p>
            <h1 className="text-2xl font-bold text-ink-900 tracking-tight">Tienda</h1>
            <p className="text-ink-500 text-xs font-semibold mt-0.5">
              Alimentos, medicamentos y accesorios.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/client/orders"
              className="w-11 h-11 rounded-full bg-white border border-line text-ink-700 flex items-center justify-center shadow-card active:scale-95 transition"
              title="Mis pedidos"
            >
              <Package className="w-5 h-5" />
            </Link>
            <button
              type="button"
              onClick={() => setShowCart(true)}
              className="relative w-11 h-11 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-brand active:scale-95 transition"
              title="Ver carrito"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-ink-900 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Sucursal */}
        {branchOptions.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {branchOptions.map((b) => {
              const active = branchId === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => selectBranch(b.id)}
                  className={`shrink-0 flex items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    active ? 'bg-ink-900 border-ink-900 text-white shadow-card' : 'bg-white border-line text-ink-700'
                  }`}
                >
                  <Store className={`w-4 h-4 ${active ? 'text-brand-400' : 'text-ink-400'}`} />
                  <span>
                    <span className="block text-[11px] font-bold leading-tight">{b.name}</span>
                    <span className={`block text-[9px] font-bold ${active ? 'text-white/60' : 'text-ink-400'}`}>
                      {b.count} producto(s){b.deliveryFee > 0 ? ` · envío ${api.formatMoney(b.deliveryFee)}` : ''}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="rounded-2xl bg-white border border-line p-1 shadow-card">
          <Input3D
            icon={<Search className="w-4 h-4 text-ink-400" />}
            placeholder="Buscar alimento, medicamento, shampoo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border-0 bg-transparent shadow-none focus:ring-0 focus:bg-transparent rounded-2xl"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 px-3.5 py-2 rounded-full text-[10px] font-bold border transition ${
                category === cat
                  ? 'bg-brand-500 text-white border-brand-500 shadow-brand'
                  : 'bg-white text-ink-600 border-line'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 gap-2 text-ink-400">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-xs font-bold uppercase">Cargando productos...</span>
          </div>
        ) : error ? (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 text-xs font-bold flex flex-col gap-2">
            <span>{error}</span>
            <Button3D variant="outline" size="sm" onClick={() => void load()}>Reintentar</Button3D>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rappi-card p-8 text-center border-dashed">
            <ShoppingBag className="w-8 h-8 mx-auto text-ink-300" />
            <p className="text-xs font-bold text-ink-600 mt-2">
              {branchProducts.length === 0 ? 'Esta sucursal aún no tiene productos.' : 'No hay productos que coincidan.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((prod) => {
              const qty = cart[prod.id] ?? 0;
              return (
                <div key={prod.id} className="rappi-card p-2.5 flex flex-col justify-between gap-2.5">
                  <div className="flex flex-col gap-2">
                    <div className="relative w-full h-28 rounded-2xl overflow-hidden bg-ink-50 border border-line">
                      {prod.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={prod.image_url} alt={prod.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag className="w-7 h-7 text-ink-300" />
                        </div>
                      )}
                      <span className="absolute top-1.5 left-1.5 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[9px] font-bold text-ink-700 border border-line">
                        {prod.category}
                      </span>
                      {qty > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {qty}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-xs text-ink-900 leading-snug line-clamp-2">{prod.name}</h3>
                      <p className="text-[10px] font-semibold text-ink-500 line-clamp-2 mt-0.5">{prod.description}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-base font-bold text-brand-600">{api.formatMoney(Number(prod.price))}</span>
                        <span className="text-[9px] font-bold text-ink-400">Stock {prod.stock}</span>
                      </div>
                    </div>
                  </div>
                  {qty > 0 ? (
                    <div className="flex items-center justify-between rounded-full bg-brand-50 border border-brand-100 px-2 py-1">
                      <button
                        type="button"
                        onClick={() => removeFromCart(prod.id)}
                        className="w-7 h-7 rounded-full bg-white text-brand-600 flex items-center justify-center"
                      >
                        {qty <= 1 ? <Trash2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                      </button>
                      <span className="text-xs font-bold text-brand-700">{qty}</span>
                      <button
                        type="button"
                        onClick={() => addToCart(prod.id)}
                        className="w-7 h-7 rounded-full bg-brand-500 text-white flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={prod.stock <= 0}
                      onClick={() => addToCart(prod.id)}
                      className="w-full rounded-full bg-brand-500 text-white py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-brand-600 active:scale-95 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {prod.stock > 0 ? 'Agregar' : 'Agotado'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {cartCount > 0 && !showCart && (
          <button
            type="button"
            onClick={() => setShowCart(true)}
            className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[416px] z-40 rounded-full bg-ink-900 text-white px-4 py-3.5 shadow-float flex items-center justify-between gap-3"
          >
            <span className="text-[11px] font-bold flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" /> {cartCount} producto(s)
            </span>
            <span className="text-[11px] font-bold flex items-center gap-1">
              Ver carrito · {api.formatMoney(cartTotal)} <ChevronRight className="w-4 h-4" />
            </span>
          </button>
        )}

        <BottomSheet
          open={showCart}
          onClose={() => setShowCart(false)}
          title={`Tu pedido (${cartCount})`}
          subtitle={selectedBranch ? `${selectedBranch.name} · ${selectedBranch.address}` : 'Tienda Paws'}
          maxHeightClass="max-h-[92dvh]"
          footer={
            cartItems.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-600">Total</span>
                  <span className="text-lg font-bold text-ink-900">{api.formatMoney(cartTotal)}</span>
                </div>
                <Button3D
                  variant="naranja"
                  size="md"
                  fullWidth
                  disabled={submitting || cartItems.length === 0}
                  onClick={() => void confirmOrder()}
                  icon={submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                >
                  {submitting ? 'Confirmando pedido...' : paymentMethod === 'online' ? 'Pagar y confirmar pedido' : 'Confirmar pedido'}
                </Button3D>
              </div>
            ) : undefined
          }
        >
          {cartItems.length === 0 ? (
            <div className="text-center py-10">
              <ShoppingCart className="w-9 h-9 mx-auto text-ink-300" />
              <p className="text-xs font-bold text-ink-600 mt-2">El carrito está vacío.</p>
              <p className="text-[10px] font-semibold text-ink-400 mt-0.5">Agrega productos de la tienda.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2.5">
                {cartItems.map(({ product, qty }) => (
                  <div key={product.id} className="flex items-center gap-3 bg-ink-50 rounded-2xl p-2.5">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white border border-line shrink-0">
                      {product.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag className="w-4 h-4 text-ink-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-ink-800 truncate">{product.name}</p>
                      <p className="text-[10px] font-bold text-brand-600">
                        {api.formatMoney(Number(product.price) * qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="w-7 h-7 rounded-full bg-white border border-line flex items-center justify-center text-ink-600"
                      >
                        {qty <= 1 ? <Trash2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{qty}</span>
                      <button
                        type="button"
                        onClick={() => addToCart(product.id)}
                        className="w-7 h-7 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {formError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-3 text-[11px] font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> {formError}
                </div>
              )}

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 mb-2">Entrega</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillment('pickup')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 text-[10px] font-bold transition ${
                      fulfillment === 'pickup' ? 'bg-mint-50 border-mint-500 text-mint-800' : 'bg-white border-line text-ink-500'
                    }`}
                  >
                    <Store className="w-4 h-4" /> Recoger en sucursal
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillment('delivery')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 text-[10px] font-bold transition ${
                      fulfillment === 'delivery' ? 'bg-brand-50 border-brand-500 text-brand-700' : 'bg-white border-line text-ink-500'
                    }`}
                  >
                    <Truck className="w-4 h-4" /> Entrega a domicilio
                  </button>
                </div>
              </div>

              {fulfillment === 'delivery' && (
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Dirección de entrega</p>
                  {addresses.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => {
                            setSelectedAddressId(addr.id);
                            setManualAddress('');
                          }}
                          className={`shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-bold transition ${
                            selectedAddressId === addr.id
                              ? 'bg-brand-500 border-brand-500 text-white'
                              : 'bg-white border-line text-ink-600'
                          }`}
                        >
                          <Bookmark className="w-3 h-3" /> {addr.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <Input3D
                    icon={<MapPin className="w-4 h-4" />}
                    placeholder="Calle, número, colonia, referencias..."
                    value={manualAddress}
                    onChange={(e) => {
                      setManualAddress(e.target.value);
                      setSelectedAddressId(null);
                    }}
                  />
                  {selectedAddressId && (
                    <p className="text-[10px] font-bold text-ink-500 bg-ink-50 rounded-xl px-3 py-2">
                      {addresses.find((a) => a.id === selectedAddressId)?.address}
                    </p>
                  )}
                </div>
              )}

              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-400 mb-2">Método de pago</p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'cash', label: 'Efectivo', icon: Banknote },
                    { id: 'card', label: 'Tarjeta', icon: CreditCard },
                    { id: 'online', label: 'En línea', icon: Wallet },
                  ] as const).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPaymentMethod(id)}
                      className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 text-[10px] font-bold transition ${
                        paymentMethod === id ? 'bg-mint-50 border-mint-500 text-mint-800' : 'bg-white border-line text-ink-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" /> {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink-400 block mb-1.5">
                  Notas para la tienda (opcional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Ej. entregar en recepción, llamar al llegar..."
                  className="w-full rounded-2xl border border-line bg-canvas p-3 text-xs font-semibold text-ink-800 outline-none focus:border-brand-400 focus:bg-white resize-none"
                />
              </div>

              <div className="rounded-2xl bg-canvas border border-line p-3.5 flex flex-col gap-1.5 text-[11px] font-bold text-ink-600">
                <div className="flex justify-between"><span>Subtotal</span><span>{api.formatMoney(subtotal)}</span></div>
                <div className="flex justify-between"><span>Impuestos</span><span>{api.formatMoney(taxes)}</span></div>
                {fulfillment === 'delivery' && (
                  <div className="flex justify-between"><span>Envío</span><span>{api.formatMoney(deliveryFee)}</span></div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-line text-ink-900 font-bold">
                  <span>Total</span><span>{api.formatMoney(cartTotal)}</span>
                </div>
              </div>
            </div>
          )}
        </BottomSheet>
      </div>
    </PullToRefresh>
  );
}

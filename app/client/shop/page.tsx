'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Button3D } from '@/components/ui/Button3D';
import { Input3D } from '@/components/ui/Input3D';
import * as api from '@/lib/operations/api';
import type { ProductRecord } from '@/lib/operations/types';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  X,
} from 'lucide-react';

export default function ClientShopPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todos');
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [showCart, setShowCart] = useState(false);
  const [orderNote, setOrderNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.fetchProducts();
        if (active) setProducts(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'No se pudo cargar la tienda.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => ['Todos', ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === 'Todos' || p.category === category;
    return matchesSearch && matchesCategory;
  });

  const cartItems = products
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({ product: p, qty: cart[p.id] }));
  const cartCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + Number(item.product.price) * item.qty, 0);

  const addToCart = (id: string) => setCart((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  const removeFromCart = (id: string) =>
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] ?? 0) <= 1) delete next[id];
      else next[id] = next[id] - 1;
      return next;
    });

  const confirmOrder = () => {
    if (cartItems.length === 0) return;
    setOrderNote(
      `Pedido listo: ${cartItems.map((i) => `${i.qty}x ${i.product.name}`).join(', ')}. Total: ${api.formatMoney(cartTotal)}.`
    );
    setCart({});
    setShowCart(false);
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Header tienda estilo Rappi */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Tienda Paws</p>
          <h1 className="text-2xl font-black text-ink-900 tracking-tight">Tienda</h1>
          <p className="text-ink-500 text-xs font-semibold mt-0.5">
            Alimentos, medicamentos y accesorios.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCart(true)}
          className="relative w-11 h-11 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-brand active:scale-95 transition shrink-0"
          title="Ver carrito"
        >
          <ShoppingCart className="w-5 h-5" />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-ink-900 text-white text-[10px] font-black flex items-center justify-center border-2 border-white">
              {cartCount}
            </span>
          )}
        </button>
      </div>

      {orderNote && (
        <div className="bg-mint-50 border border-mint-200 rounded-2xl p-3 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-mint-600 shrink-0 mt-0.5" />
          <p className="text-[11px] font-bold text-mint-800">
            {orderNote} Preséntalo en recepción para pagar y recoger.
          </p>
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
            onClick={() => setCategory(cat)}
            className={`shrink-0 px-3.5 py-2 rounded-full text-[10px] font-black border transition ${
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
          <span className="text-xs font-black uppercase">Cargando productos...</span>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 text-xs font-bold">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rappi-card p-8 text-center border-dashed">
          <ShoppingBag className="w-8 h-8 mx-auto text-ink-300" />
          <p className="text-xs font-black text-ink-600 mt-2">No hay productos que coincidan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((prod) => (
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
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[9px] font-black text-ink-700 border border-line">
                    {prod.category}
                  </span>
                </div>
                <div>
                  <h3 className="font-black text-xs text-ink-900 leading-snug line-clamp-2">{prod.name}</h3>
                  <p className="text-[10px] font-semibold text-ink-500 line-clamp-2 mt-0.5">{prod.description}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-base font-black text-brand-600">{api.formatMoney(Number(prod.price))}</span>
                    <span className="text-[9px] font-bold text-ink-400">Stock {prod.stock}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={prod.stock <= 0}
                onClick={() => addToCart(prod.id)}
                className="w-full rounded-full bg-brand-500 text-white py-2.5 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-40 hover:bg-brand-600 active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                {prod.stock > 0 ? 'Agregar' : 'Agotado'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Carrito estilo Rappi (hoja inferior) */}
      {showCart && (
        <div className="fixed inset-0 z-[120] bg-ink-900/60 backdrop-blur-sm flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-[28px] shadow-2xl max-h-[82dvh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-4 border-b border-line">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-brand-500">Tu pedido</p>
                <p className="text-base font-black text-ink-900">Carrito ({cartCount})</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="w-9 h-9 rounded-full bg-ink-50 text-ink-600 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {cartItems.length === 0 ? (
                <div className="text-center py-10">
                  <ShoppingCart className="w-9 h-9 mx-auto text-ink-300" />
                  <p className="text-xs font-black text-ink-600 mt-2">El carrito está vacío.</p>
                  <p className="text-[10px] font-semibold text-ink-400 mt-0.5">Agrega productos de la tienda.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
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
                        <p className="text-[11px] font-black text-ink-800 truncate">{product.name}</p>
                        <p className="text-[10px] font-black text-brand-600">
                          {api.formatMoney(Number(product.price) * qty)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => (qty <= 1 ? setCart((p) => { const n = { ...p }; delete n[product.id]; return n; }) : removeFromCart(product.id))}
                          className="w-7 h-7 rounded-full bg-white border border-line flex items-center justify-center text-ink-600"
                        >
                          {qty <= 1 ? <Trash2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                        </button>
                        <span className="text-xs font-black w-5 text-center">{qty}</span>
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
              )}
            </div>

            {cartItems.length > 0 && (
              <div className="px-4 pt-3 pb-4 border-t border-line bg-white" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black text-ink-600">Total</span>
                  <span className="text-lg font-black text-ink-900">{api.formatMoney(cartTotal)}</span>
                </div>
                <Button3D
                  variant="naranja"
                  size="md"
                  fullWidth
                  onClick={confirmOrder}
                  icon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Confirmar pedido para recoger
                </Button3D>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

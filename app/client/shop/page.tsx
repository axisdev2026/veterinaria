'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import * as api from '@/lib/operations/api';
import type { ProductRecord } from '@/lib/operations/types';
import { ShoppingBag, Search, ShoppingCart, Minus, Plus, Trash2, Loader2, CheckCircle2 } from 'lucide-react';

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
    <div className="flex flex-col gap-5 pb-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-black uppercase tracking-wider text-pawsBlue-500">Tienda Paws</p>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-pawsBlue-500" /> Tienda
          </h1>
          <p className="text-slate-500 text-xs font-semibold mt-0.5">
            Alimentos, medicamentos y accesorios disponibles en sucursal.
          </p>
        </div>
        <Button3D variant="blue" size="sm" onClick={() => setShowCart(!showCart)} icon={<ShoppingCart className="w-4 h-4" />}>
          {cartCount}
        </Button3D>
      </div>

      {orderNote && (
        <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-3 flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <p className="text-[11px] font-bold text-emerald-800">{orderNote} Preséntalo en recepción para pagar y recoger.</p>
        </div>
      )}

      {showCart && (
        <Card3D interactive={false} className="bg-white border-2 border-pawsBlue-100 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Tu carrito</p>
          {cartItems.length === 0 ? (
            <p className="text-xs font-bold text-slate-500">El carrito está vacío.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {cartItems.map(({ product, qty }) => (
                <div key={product.id} className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] font-black text-slate-800 truncate">{product.name}</p>
                    <p className="text-[10px] font-bold text-slate-500">{api.formatMoney(Number(product.price) * qty)}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => removeFromCart(product.id)} className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-black w-5 text-center">{qty}</span>
                    <button onClick={() => addToCart(product.id)} className="w-7 h-7 rounded-lg bg-pawsBlue-100 flex items-center justify-center">
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-xs font-black text-slate-700">Total</span>
                <span className="text-sm font-black text-pawsBlue-600">{api.formatMoney(cartTotal)}</span>
              </div>
              <Button3D variant="blue" size="sm" fullWidth onClick={confirmOrder} icon={<CheckCircle2 className="w-4 h-4" />}>
                Confirmar pedido para recoger
              </Button3D>
            </div>
          )}
        </Card3D>
      )}

      <Input3D
        icon={<Search className="w-4 h-4 text-slate-400" />}
        placeholder="Buscar alimento, medicamento, shampoo..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-[10px] font-black border-2 transition ${
              category === cat ? 'bg-pawsBlue-500 text-white border-pawsBlue-500' : 'bg-white text-slate-600 border-slate-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 gap-2 text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-xs font-black uppercase">Cargando productos...</span>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-4 text-xs font-bold">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center border-2 border-dashed border-slate-100">
          <ShoppingBag className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-xs font-black text-slate-600 mt-2">No hay productos que coincidan.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((prod) => (
            <Card3D key={prod.id} interactive={false} className="bg-white border border-slate-100 p-3 flex flex-col justify-between gap-3 rounded-3xl">
              <div className="flex flex-col gap-2">
                <div className="relative w-full h-28 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                  {prod.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={prod.image_url} alt={prod.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ShoppingBag className="w-7 h-7 text-slate-300" />
                    </div>
                  )}
                  <div className="absolute top-1.5 left-1.5">
                    <Badge3D variant="blue" className="text-[9px] px-2 py-0.5">{prod.category}</Badge3D>
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-xs text-slate-900 leading-snug line-clamp-2">{prod.name}</h3>
                  <p className="text-[10px] font-semibold text-slate-500 line-clamp-2 mt-0.5">{prod.description}</p>
                  <span className="text-base font-black text-pawsBlue-600 block mt-1">{api.formatMoney(Number(prod.price))}</span>
                  <span className="text-[9px] font-bold text-slate-400">Stock: {prod.stock}</span>
                </div>
              </div>
              <Button3D
                variant="blue"
                fullWidth
                size="sm"
                disabled={prod.stock <= 0}
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => addToCart(prod.id)}
              >
                {prod.stock > 0 ? 'Agregar' : 'Agotado'}
              </Button3D>
            </Card3D>
          ))}
        </div>
      )}
    </div>
  );
}

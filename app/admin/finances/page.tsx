'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  TrendingDown,
  Plus,
  Package,
  Search,
  ShoppingCart,
  Receipt,
  Minus
} from 'lucide-react';

export default function AdminFinancesPage() {
  const [cart, setCart] = useState<{ id: string; name: string; price: number; qty: number }[]>([
    { id: '1', name: 'Alimento Pro Plan Adulto 3kg', price: 650.0, qty: 1 },
    { id: '2', name: 'Amoxicilina 250mg 10 Tabs', price: 180.0, qty: 2 },
  ]);

  const products = [
    { id: '1', name: 'Alimento Pro Plan Adulto 3kg', category: 'Alimento', price: 650.0, stock: 14 },
    { id: '2', name: 'Amoxicilina 250mg 10 Tabs', category: 'Medicamento', price: 180.0, stock: 25 },
    { id: '3', name: 'Shampoo Ketoconazol 250ml', category: 'Estética', price: 240.0, stock: 8 },
    { id: '4', name: 'Desparasitante Simparica Trio 10-20kg', category: 'Medicamento', price: 420.0, stock: 18 },
  ];

  const expenses = [
    { concept: 'Insumos Médicos & Jeringas', category: 'Insumos', amount: '$1,250.00', date: 'Hoy' },
    { concept: 'Renta de Local Consultorio', category: 'Fijo', amount: '$8,500.00', date: '01 Feb' },
    { concept: 'Gasolina Vehículo Domicilios', category: 'Transporte', amount: '$600.00', date: '12 Feb' },
  ];

  const totalCart = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  return (
    <div className="flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-emerald-600" /> Caja, Ventas & Gastos
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Control financiero total en tiempo real sin libretas ni hojas de Excel.
          </p>
        </div>

        <Button3D variant="amber" icon={<Plus className="w-4 h-4" />}>
          Registrar Nuevo Gasto
        </Button3D>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card3D depth="md" className="flex items-center justify-between p-5">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Ingresos Totales (Mes)</span>
            <h3 className="text-3xl font-black text-emerald-600 mt-1">$48,250.00</h3>
            <p className="text-xs text-slate-500 font-semibold mt-1">Citas + Ventas de Mostrador</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <TrendingUp className="w-6 h-6" />
          </div>
        </Card3D>

        <Card3D depth="md" className="flex items-center justify-between p-5">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Gastos Operativos (Mes)</span>
            <h3 className="text-3xl font-black text-rose-600 mt-1">$10,350.00</h3>
            <p className="text-xs text-slate-500 font-semibold mt-1">Insumos, Servicios, Gasolina</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
            <TrendingDown className="w-6 h-6" />
          </div>
        </Card3D>

        <Card3D depth="md" className="flex items-center justify-between p-5">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Balance Neto</span>
            <h3 className="text-3xl font-black text-slate-900 mt-1">$37,900.00</h3>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Ganancia Limpia</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <DollarSign className="w-6 h-6" />
          </div>
        </Card3D>
      </div>

      {/* POS Point of Sale Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Products Catalogue */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-brand-600" /> Punto de Venta / Inventario
          </h2>

          <Input3D icon={<Search className="w-5 h-5" />} placeholder="Buscar medicamento o producto..." />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {products.map((prod) => (
              <Card3D key={prod.id} depth="sm" interactive={true} className="flex flex-col justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center justify-between">
                    <Badge3D variant="blue">{prod.category}</Badge3D>
                    <span className="text-xs font-bold text-slate-500">Stock: {prod.stock}</span>
                  </div>
                  <h4 className="font-extrabold text-base text-slate-900 mt-2">{prod.name}</h4>
                  <span className="text-xl font-black text-emerald-600 block mt-1">${prod.price.toFixed(2)}</span>
                </div>

                <Button3D
                  variant="brand"
                  size="sm"
                  icon={<ShoppingCart className="w-4 h-4" />}
                  onClick={() => {
                    const existing = cart.find(c => c.id === prod.id);
                    if (existing) {
                      setCart(cart.map(c => c.id === prod.id ? { ...c, qty: c.qty + 1 } : c));
                    } else {
                      setCart([...cart, { id: prod.id, name: prod.name, price: prod.price, qty: 1 }]);
                    }
                  }}
                >
                  Agregar a Caja
                </Button3D>
              </Card3D>
            ))}
          </div>
        </div>

        {/* Cart & Ticket Checkout */}
        <div className="flex flex-col gap-4">
          <Card3D depth="md" glass={false} className="bg-white p-6 flex flex-col gap-5">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 border-b pb-3">
              <Receipt className="w-5 h-5 text-brand-600" /> Ticket de Venta Actual
            </h3>

            <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border text-xs">
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-extrabold text-slate-900 truncate">{item.name}</span>
                    <span className="text-slate-500 font-semibold">${item.price.toFixed(2)} c/u</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        if (item.qty > 1) {
                          setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty - 1 } : c));
                        } else {
                          setCart(cart.filter(c => c.id !== item.id));
                        }
                      }}
                      className="w-6 h-6 rounded-lg bg-slate-200 flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <span className="font-black text-slate-900 text-sm">{item.qty}</span>
                    <button
                      onClick={() => setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c))}
                      className="w-6 h-6 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t pt-4 flex flex-col gap-2">
              <div className="flex items-center justify-between text-slate-600 font-bold text-sm">
                <span>Subtotal:</span>
                <span>${totalCart.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-slate-900 font-black text-xl">
                <span>Total a Cobrar:</span>
                <span className="text-brand-600">${totalCart.toFixed(2)}</span>
              </div>
            </div>

            <Button3D variant="brand" fullWidth size="lg" icon={<DollarSign className="w-5 h-5" />}>
              Cobrar Venta (Efectivo / Tarjeta)
            </Button3D>
          </Card3D>

          {/* Expenses List */}
          <Card3D depth="sm" className="flex flex-col gap-3 p-4">
            <h4 className="font-extrabold text-sm text-slate-900">Gastos Recientes</h4>
            <div className="flex flex-col gap-2">
              {expenses.map((exp, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs bg-rose-50 p-2.5 rounded-xl border border-rose-100">
                  <div>
                    <span className="font-extrabold text-rose-950 block">{exp.concept}</span>
                    <span className="text-[10px] text-rose-700 font-semibold">{exp.category} • {exp.date}</span>
                  </div>
                  <span className="font-black text-rose-700 text-sm">{exp.amount}</span>
                </div>
              ))}
            </div>
          </Card3D>
        </div>
      </div>
    </div>
  );
}

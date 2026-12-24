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
  Minus,
  Calendar,
  Building2,
  Filter,
  CheckCircle2,
  X,
  CreditCard,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  FileText
} from 'lucide-react';

export default function AdminFinancesPage() {
  // Navigation Tabs State
  const [activeTab, setActiveTab] = useState<'pos' | 'income' | 'expenses'>('income');

  // Filters State
  const [timePeriod, setTimePeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [selectedBranch, setSelectedBranch] = useState<'all' | 'centro' | 'norte'>('all');

  // Modals State
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  // Form State: New Income
  const [incConcept, setIncConcept] = useState('');
  const [incCategory, setIncCategory] = useState('Consulta');
  const [incAmount, setIncAmount] = useState('');
  const [incBranch, setIncBranch] = useState('Sucursal Centro');
  const [incPaymentMethod, setIncPaymentMethod] = useState('Efectivo');
  const [incReference, setIncReference] = useState('');

  // Form State: New Expense
  const [expConcept, setExpConcept] = useState('');
  const [expCategory, setExpCategory] = useState('Insumos');
  const [expAmount, setExpAmount] = useState('');
  const [expBranch, setExpBranch] = useState('Sucursal Centro');
  const [expStatus, setExpStatus] = useState('Pagado');

  // POS Cart State
  const [cart, setCart] = useState<{ id: string; name: string; price: number; qty: number }[]>([
    { id: '1', name: 'Alimento Pro Plan Adulto 3kg', price: 650.0, qty: 1 },
    { id: '2', name: 'Amoxicilina 250mg 10 Tabs', price: 180.0, qty: 2 },
  ]);

  const [products] = useState([
    { id: '1', name: 'Alimento Pro Plan Adulto 3kg', category: 'Alimento', price: 650.0, stock: 14 },
    { id: '2', name: 'Amoxicilina 250mg 10 Tabs', category: 'Medicamento', price: 180.0, stock: 25 },
    { id: '3', name: 'Shampoo Ketoconazol 250ml', category: 'Estética', price: 240.0, stock: 8 },
    { id: '4', name: 'Desparasitante Simparica Trio 10-20kg', category: 'Medicamento', price: 420.0, stock: 18 },
  ]);

  // Income Data List
  const [incomeList, setIncomeList] = useState([
    { id: 'i1', date: '29 Jul 2026', concept: 'Consulta Médica General + Vacuna', category: 'Consulta', branch: 'Sucursal Centro', method: 'Terminal / Tarjeta', subtotal: 850.0, tax: 136.0, total: 986.0, type: 'Automático' },
    { id: 'i2', date: '29 Jul 2026', concept: 'Venta de Mostrador - Alimento & Fármacos', category: 'Punto de Venta', branch: 'Sucursal Centro', method: 'Efectivo', subtotal: 1010.0, tax: 161.6, total: 1171.6, type: 'Automático' },
    { id: 'i3', date: '28 Jul 2026', concept: 'Abono Paquete Cirugía Ortopédica', category: 'Cirugía', branch: 'Sucursal Norte', method: 'Transferencia', subtotal: 3500.0, tax: 560.0, total: 4060.0, type: 'Manual' },
    { id: 'i4', date: '27 Jul 2026', concept: 'Servicio Baño y Estética a Domicilio', category: 'Grooming', branch: 'Sucursal Centro', method: 'Efectivo', subtotal: 600.0, tax: 96.0, total: 696.0, type: 'Automático' },
    { id: 'i5', date: '25 Jul 2026', concept: 'Convenio Especial Albergue Canino', category: 'Donación / Convenio', branch: 'Sucursal Norte', method: 'Transferencia', subtotal: 5000.0, tax: 0.0, total: 5000.0, type: 'Manual' },
  ]);

  // Expenses Data List
  const [expenseList, setExpenseList] = useState([
    { id: 'e1', date: '29 Jul 2026', concept: 'Insumos Médicos & Jeringas 5ml', category: 'Insumos', branch: 'Sucursal Centro', status: 'Pagado', amount: 1250.0 },
    { id: 'e2', date: '28 Jul 2026', concept: 'Gasolina Unidad Móvil #1', category: 'Transporte', branch: 'Sucursal Centro', status: 'Pagado', amount: 650.0 },
    { id: 'e3', date: '01 Jul 2026', concept: 'Renta Mensual Local Consultorio Centro', category: 'Renta & Local', branch: 'Sucursal Centro', status: 'Pagado', amount: 8500.0 },
    { id: 'e4', date: '01 Jul 2026', concept: 'Renta Mensual Local Norte', category: 'Renta & Local', branch: 'Sucursal Norte', status: 'Pagado', amount: 7200.0 },
    { id: 'e5', date: '15 Jul 2026', concept: 'Servicio de Internet y Telefonía', category: 'Servicios', branch: 'Sucursal Centro', status: 'Pagado', amount: 890.0 },
  ]);

  // Handlers for Additions
  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    if (!incConcept || !incAmount) return;

    const amountNum = parseFloat(incAmount) || 0;
    const taxNum = amountNum * 0.16;

    const newItem = {
      id: `i-${Date.now()}`,
      date: 'Hoy (29 Jul)',
      concept: incConcept,
      category: incCategory,
      branch: incBranch,
      method: incPaymentMethod,
      subtotal: amountNum,
      tax: taxNum,
      total: amountNum + taxNum,
      type: 'Manual'
    };

    setIncomeList([newItem, ...incomeList]);
    setShowIncomeModal(false);

    // Reset
    setIncConcept('');
    setIncAmount('');
    setIncReference('');
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expConcept || !expAmount) return;

    const newItem = {
      id: `e-${Date.now()}`,
      date: 'Hoy (29 Jul)',
      concept: expConcept,
      category: expCategory,
      branch: expBranch,
      status: expStatus,
      amount: parseFloat(expAmount) || 0
    };

    setExpenseList([newItem, ...expenseList]);
    setShowExpenseModal(false);

    // Reset
    setExpConcept('');
    setExpAmount('');
  };

  const handlePOSCheckout = () => {
    if (cart.length === 0) return;
    const totalCartVal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
    const taxVal = totalCartVal * 0.16;

    const newSale = {
      id: `pos-${Date.now()}`,
      date: 'Hoy (Ahora)',
      concept: `Venta POS (${cart.length} productos)`,
      category: 'Punto de Venta',
      branch: 'Sucursal Centro',
      method: 'Efectivo',
      subtotal: totalCartVal,
      tax: taxVal,
      total: totalCartVal + taxVal,
      type: 'Automático'
    };

    setIncomeList([newSale, ...incomeList]);
    setCart([]);
    alert('¡Venta cobrada con éxito e integrada a los Ingresos!');
  };

  // Calculations based on filter
  const filteredIncomes = incomeList.filter(item => {
    if (selectedBranch === 'centro' && item.branch !== 'Sucursal Centro') return false;
    if (selectedBranch === 'norte' && item.branch !== 'Sucursal Norte') return false;
    return true;
  });

  const filteredExpenses = expenseList.filter(item => {
    if (selectedBranch === 'centro' && item.branch !== 'Sucursal Centro') return false;
    if (selectedBranch === 'norte' && item.branch !== 'Sucursal Norte') return false;
    return true;
  });

  const totalIncome = filteredIncomes.reduce((acc, item) => acc + item.total, 0);
  const totalExpense = filteredExpenses.reduce((acc, item) => acc + item.amount, 0);
  const netBalance = totalIncome - totalExpense;

  const totalCart = cart.reduce((acc, item) => acc + item.price * item.qty, 0);

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans">

      {/* Header & Main Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-emerald-600" /> Control Financiero
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Gestión independiente de Ingresos, Egresos y Punto de Venta con desglose de IVA.
          </p>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-3 flex-wrap">
          <Button3D variant="green" icon={<Plus className="w-4 h-4" />} onClick={() => setShowIncomeModal(true)}>
            Registrar Ingreso Manual
          </Button3D>
          <Button3D variant="amber" icon={<Plus className="w-4 h-4" />} onClick={() => setShowExpenseModal(true)}>
            Registrar Gasto / Egreso
          </Button3D>
        </div>
      </div>

      {/* TOOLBAR DE FILTROS: Período Temporal & Sucursal */}
      <div className="bg-white border-2 border-slate-100 p-4 rounded-3xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Filtro Temporal */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase text-slate-400 flex items-center gap-1 shrink-0">
            <Calendar className="w-4 h-4 text-pawsBlue-600" /> Período:
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setTimePeriod('day')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                timePeriod === 'day' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Hoy (Día)
            </button>
            <button
              onClick={() => setTimePeriod('week')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                timePeriod === 'week' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Esta Semana
            </button>
            <button
              onClick={() => setTimePeriod('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                timePeriod === 'month' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Este Mes
            </button>
            <button
              onClick={() => setTimePeriod('year')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                timePeriod === 'year' ? 'bg-slate-900 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Año 2026
            </button>
          </div>
        </div>

        {/* Filtro por Sucursal */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-black uppercase text-slate-400 flex items-center gap-1">
            <Building2 className="w-4 h-4 text-emerald-600" /> Sucursal:
          </span>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value as any)}
            className="text-xs font-black bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-pawsBlue-500 cursor-pointer"
          >
            <option value="all">🌐 Consolidado (Todas)</option>
            <option value="centro">📍 Sucursal Centro</option>
            <option value="norte">📍 Sucursal Norte</option>
          </select>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card3D depth="md" className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Ingresos Totales ({timePeriod === 'day' ? 'Hoy' : timePeriod === 'week' ? 'Semana' : timePeriod === 'month' ? 'Mes' : 'Año'})</span>
            <h3 className="text-3xl font-black text-emerald-600 mt-1">${totalIncome.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            <p className="text-xs text-slate-500 font-semibold mt-1 flex items-center gap-1 text-emerald-700">
              <ArrowUpRight className="w-3.5 h-3.5" /> Incluye Citas, POS e Ingresos Manuales
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shadow-sm">
            <TrendingUp className="w-6 h-6" />
          </div>
        </Card3D>

        <Card3D depth="md" className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Egresos & Gastos ({timePeriod === 'day' ? 'Hoy' : timePeriod === 'week' ? 'Semana' : timePeriod === 'month' ? 'Mes' : 'Año'})</span>
            <h3 className="text-3xl font-black text-rose-600 mt-1">${totalExpense.toLocaleString('es-MX', { minimumFractionDigits: 2 })}</h3>
            <p className="text-xs text-slate-500 font-semibold mt-1 flex items-center gap-1 text-rose-700">
              <ArrowDownRight className="w-3.5 h-3.5" /> Insumos, Servicios, Renta y Mantenimiento
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold shadow-sm">
            <TrendingDown className="w-6 h-6" />
          </div>
        </Card3D>

        <Card3D depth="md" className="flex items-center justify-between p-5 bg-white border border-slate-100 rounded-3xl">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase">Balance Neto Limpio</span>
            <h3 className={`text-3xl font-black mt-1 ${netBalance >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              ${netBalance.toLocaleString('es-MX', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-xs text-emerald-600 font-semibold mt-1">Ganancia Operativa Neta</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold shadow-sm">
            <DollarSign className="w-6 h-6" />
          </div>
        </Card3D>
      </div>

      {/* PESTAÑAS DE NAVEGACIÓN PRINCIPAL */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('income')}
          className={`pb-3 px-5 text-sm font-black transition-all flex items-center gap-2 border-b-4 ${
            activeTab === 'income'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <TrendingUp className="w-4 h-4" /> 📈 Control de Ingresos ({filteredIncomes.length})
        </button>

        <button
          onClick={() => setActiveTab('expenses')}
          className={`pb-3 px-5 text-sm font-black transition-all flex items-center gap-2 border-b-4 ${
            activeTab === 'expenses'
              ? 'border-rose-500 text-rose-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <TrendingDown className="w-4 h-4" /> 📉 Control de Egresos & Gastos ({filteredExpenses.length})
        </button>

        <button
          onClick={() => setActiveTab('pos')}
          className={`pb-3 px-5 text-sm font-black transition-all flex items-center gap-2 border-b-4 ${
            activeTab === 'pos'
              ? 'border-pawsBlue-500 text-pawsBlue-600'
              : 'border-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <ShoppingCart className="w-4 h-4" /> 🛒 Punto de Venta (POS)
        </button>
      </div>

      {/* TAB 1: INGRESOS & ENTRADAS DETALLADAS */}
      {activeTab === 'income' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900">Historial de Ingresos y Ventas</h2>
              <p className="text-xs text-slate-500 font-bold">Listado completo con desglose de IVA (16%) y tipo de entrada.</p>
            </div>
            <Button3D variant="green" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowIncomeModal(true)}>
              Agregar Ingreso
            </Button3D>
          </div>

          <Card3D className="bg-white border border-slate-100 p-0 rounded-[28px] overflow-hidden shadow-clean-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-bold text-slate-700">
                <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-4">Fecha</th>
                    <th className="p-4">Concepto / Descripción</th>
                    <th className="p-4">Categoría</th>
                    <th className="p-4">Sucursal</th>
                    <th className="p-4">Método de Pago</th>
                    <th className="p-4 text-right">Subtotal</th>
                    <th className="p-4 text-right">IVA (16%)</th>
                    <th className="p-4 text-right">Total Final</th>
                    <th className="p-4 text-center">Origen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredIncomes.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 text-slate-500 font-extrabold whitespace-nowrap">{item.date}</td>
                      <td className="p-4 font-black text-slate-900">{item.concept}</td>
                      <td className="p-4">
                        <Badge3D variant="blue" className="text-[10px]">{item.category}</Badge3D>
                      </td>
                      <td className="p-4 text-slate-600">{item.branch}</td>
                      <td className="p-4 text-slate-600 font-extrabold">{item.method}</td>
                      <td className="p-4 text-right text-slate-500">${item.subtotal.toFixed(2)}</td>
                      <td className="p-4 text-right text-slate-400">${item.tax.toFixed(2)}</td>
                      <td className="p-4 text-right font-black text-emerald-600 text-sm">${item.total.toFixed(2)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                          item.type === 'Manual' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.type}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card3D>
        </div>
      )}

      {/* TAB 2: EGRESOS & GASTOS DETALLADOS */}
      {activeTab === 'expenses' && (
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-slate-900">Historial de Gastos y Salidas</h2>
              <p className="text-xs text-slate-500 font-bold">Control estricto de insumos, servicios, sueldos y mantenimientos.</p>
            </div>
            <Button3D variant="amber" size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowExpenseModal(true)}>
              Agregar Gasto
            </Button3D>
          </div>

          <Card3D className="bg-white border border-slate-100 p-0 rounded-[28px] overflow-hidden shadow-clean-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-bold text-slate-700">
                <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="p-4">Fecha</th>
                    <th className="p-4">Concepto del Gasto</th>
                    <th className="p-4">Categoría</th>
                    <th className="p-4">Sucursal</th>
                    <th className="p-4">Estado</th>
                    <th className="p-4 text-right">Monto Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 text-slate-500 font-extrabold whitespace-nowrap">{exp.date}</td>
                      <td className="p-4 font-black text-slate-900">{exp.concept}</td>
                      <td className="p-4">
                        <Badge3D variant="slate" className="text-[10px]">{exp.category}</Badge3D>
                      </td>
                      <td className="p-4 text-slate-600">{exp.branch}</td>
                      <td className="p-4">
                        <Badge3D variant={exp.status === 'Pagado' ? 'green' : 'amber'} className="text-[9px]">
                          {exp.status}
                        </Badge3D>
                      </td>
                      <td className="p-4 text-right font-black text-rose-600 text-sm">${exp.amount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card3D>
        </div>
      )}

      {/* TAB 3: PUNTO DE VENTA (POS) */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-200">
          {/* Catalogo de Productos */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-pawsBlue-600" /> Catálogo de Productos y Mostrador
            </h2>

            <Input3D icon={<Search className="w-5 h-5" />} placeholder="Buscar medicamento, alimento o accesorio..." />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((prod) => (
                <Card3D key={prod.id} depth="sm" interactive={true} className="flex flex-col justify-between gap-3 p-4 bg-white border border-slate-100 rounded-3xl">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge3D variant="blue">{prod.category}</Badge3D>
                      <span className="text-xs font-bold text-slate-500">Stock: {prod.stock}</span>
                    </div>
                    <h4 className="font-extrabold text-base text-slate-900 mt-2">{prod.name}</h4>
                    <span className="text-xl font-black text-emerald-600 block mt-1">${prod.price.toFixed(2)}</span>
                  </div>

                  <Button3D
                    variant="blue"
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

          {/* Ticket de Caja */}
          <div className="flex flex-col gap-4">
            <Card3D depth="md" glass={false} className="bg-white p-6 flex flex-col gap-5 rounded-[32px] border border-slate-200 shadow-clean-card">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Receipt className="w-5 h-5 text-pawsBlue-600" /> Ticket de Venta Actual
              </h3>

              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 font-bold py-6">El carrito está vacío</p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs">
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
                          className="w-6 h-6 rounded-lg bg-pawsBlue-500 text-white flex items-center justify-center font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {cart.length > 0 && (
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-slate-500 font-bold text-xs">
                    <span>Subtotal:</span>
                    <span>${totalCart.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 font-bold text-xs">
                    <span>IVA (16%):</span>
                    <span>${(totalCart * 0.16).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-900 font-black text-xl pt-2 border-t border-slate-100">
                    <span>Total a Cobrar:</span>
                    <span className="text-emerald-600">${(totalCart * 1.16).toFixed(2)}</span>
                  </div>
                </div>
              )}

              <Button3D
                variant="green"
                fullWidth
                size="lg"
                disabled={cart.length === 0}
                icon={<DollarSign className="w-5 h-5" />}
                onClick={handlePOSCheckout}
              >
                Cobrar y Registrar Ingreso
              </Button3D>
            </Card3D>
          </div>
        </div>
      )}

      {/* MODAL: Registrar Ingreso Manual */}
      {showIncomeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" /> Registrar Nuevo Ingreso Manual
                </h3>
                <p className="text-xs text-slate-500 font-bold">Captura pagos directos, donaciones o transferencias.</p>
              </div>
              <button onClick={() => setShowIncomeModal(false)} className="text-slate-400 hover:text-slate-600 font-black">✕</button>
            </div>

            <form onSubmit={handleAddIncome} className="flex flex-col gap-4">
              <Input3D
                label="Concepto del Ingreso"
                placeholder="Ej. Abono Paquete Cirugía Canina"
                value={incConcept}
                onChange={(e) => setIncConcept(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Categoría</label>
                  <select
                    value={incCategory}
                    onChange={(e) => setIncCategory(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Consulta">Consulta Médica</option>
                    <option value="Cirugía">Cirugía / Hospital</option>
                    <option value="Grooming">Baño / Estética</option>
                    <option value="Donación / Convenio">Donación / Convenio</option>
                    <option value="Otro">Otro Ingreso</option>
                  </select>
                </div>

                <Input3D
                  label="Monto Neto ($ MXN)"
                  type="number"
                  placeholder="0.00"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Sucursal</label>
                  <select
                    value={incBranch}
                    onChange={(e) => setIncBranch(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Sucursal Centro">Sucursal Centro</option>
                    <option value="Sucursal Norte">Sucursal Norte</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Método de Pago</label>
                  <select
                    value={incPaymentMethod}
                    onChange={(e) => setIncPaymentMethod(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Terminal / Tarjeta">Terminal / Tarjeta</option>
                    <option value="Transferencia">Transferencia bancaria</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 mt-2">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowIncomeModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="green" fullWidth icon={<CheckCircle2 className="w-4 h-4" />}>Guardar Ingreso</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Registrar Gasto / Egreso */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-lg w-full p-6 flex flex-col gap-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-rose-600" /> Registrar Nuevo Gasto / Egreso
                </h3>
                <p className="text-xs text-slate-500 font-bold">Registro de compras, servicios o pagos de sucursal.</p>
              </div>
              <button onClick={() => setShowExpenseModal(false)} className="text-slate-400 hover:text-slate-600 font-black">✕</button>
            </div>

            <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
              <Input3D
                label="Concepto del Gasto"
                placeholder="Ej. Insumos Quirúrgicos y Gasas"
                value={expConcept}
                onChange={(e) => setExpConcept(e.target.value)}
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Categoría</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Insumos">Insumos Médicos</option>
                    <option value="Renta & Local">Renta & Local</option>
                    <option value="Transporte">Gasolina / Transporte</option>
                    <option value="Servicios">Servicios (Luz/Agua/Net)</option>
                    <option value="Mantenimiento">Mantenimiento</option>
                  </select>
                </div>

                <Input3D
                  label="Monto Total ($ MXN)"
                  type="number"
                  placeholder="0.00"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Sucursal</label>
                  <select
                    value={expBranch}
                    onChange={(e) => setExpBranch(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Sucursal Centro">Sucursal Centro</option>
                    <option value="Sucursal Norte">Sucursal Norte</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-700 uppercase">Estado de Pago</label>
                  <select
                    value={expStatus}
                    onChange={(e) => setExpStatus(e.target.value)}
                    className="p-3 rounded-2xl border-2 border-slate-200 text-xs font-bold text-slate-800 bg-white"
                  >
                    <option value="Pagado">Pagado</option>
                    <option value="Pendiente">Pendiente de pago</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 mt-2">
                <Button3D type="button" variant="ghost" fullWidth onClick={() => setShowExpenseModal(false)}>Cancelar</Button3D>
                <Button3D type="submit" variant="amber" fullWidth icon={<CheckCircle2 className="w-4 h-4" />}>Guardar Gasto</Button3D>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge3D } from '@/components/ui/Badge3D';
import { Button3D } from '@/components/ui/Button3D';
import {
  Stethoscope,
  LayoutDashboard,
  Dog,
  Calendar,
  DollarSign,
  MessageSquare,
  Navigation,
  Menu,
  X,
  User,
  ChevronRight,
  ArrowLeft,
  Building2,
  Map,
  Megaphone,
  ShieldAlert,
  Car
} from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // SIMULADOR DE ROLES RBAC (Para pruebas de permisos)
  const [activeRole, setActiveRole] = useState<'super_admin' | 'manager' | 'vet' | 'driver'>('super_admin');

  // Ocultar márgenes y padding en la pantalla de tracking para vista de mapa completo
  const isFleetTrackingScreen = pathname === '/admin/tracking';

  const allNavItems = [
    { name: 'Dashboard Central', href: '/admin/dashboard', icon: LayoutDashboard, roles: ['super_admin', 'manager', 'vet', 'driver'] },
    { name: 'Sucursales & Personal', href: '/admin/branches', icon: Building2, roles: ['super_admin', 'manager'] },
    { name: 'Expedientes Clínicos', href: '/admin/pets', icon: Dog, roles: ['super_admin', 'manager', 'vet'] },
    { name: 'Agenda de Citas', href: '/admin/appointments', icon: Calendar, roles: ['super_admin', 'manager', 'vet', 'driver'] },
    { name: 'Rastreo Flotilla (GPS)', href: '/admin/tracking', icon: Map, roles: ['super_admin', 'manager', 'vet', 'driver'] },
    { name: 'Marketing & Promos', href: '/admin/promotions', icon: Megaphone, roles: ['super_admin'] },
    { name: 'Ventas & Gastos', href: '/admin/finances', icon: DollarSign, roles: ['super_admin', 'manager'] },
    { name: 'WhatsApp Bot (IA)', href: '/admin/whatsapp', icon: MessageSquare, roles: ['super_admin'] },
  ];

  // Filtrar items del menú según el rol activo
  const filteredNavItems = allNavItems.filter(item => item.roles.includes(activeRole));

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col md:flex-row text-slate-900 font-sans overflow-hidden">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-white text-slate-900 p-4 flex items-center justify-between sticky top-0 z-50 border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-vetGreen-500 to-vetGreen-600 flex items-center justify-center text-white shadow-sm">
            <Stethoscope className="w-5 h-5" />
          </div>
          <span className="font-black text-lg text-slate-900">VetCare Partner</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-slate-100 text-slate-700"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Desktop & Mobile Drawer */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-[60] w-72 bg-white text-slate-900 p-6 flex flex-col justify-between border-r border-slate-200/80 transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-5">
          {/* Brand Logo */}
          <div className="flex items-center justify-between">
            <Link href="/admin/dashboard" className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-vetGreen-500 to-vetGreen-600 flex items-center justify-center text-white shadow-btn-green-3d">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-black text-xl text-slate-900 tracking-tight">VetCare</h2>
                <Badge3D variant="green" className="text-[10px] py-0 px-2 mt-0.5">
                  Sucursal Centro
                </Badge3D>
              </div>
            </Link>
          </div>

          {/* SIMULADOR DE ROLE PERMISOS (RBAC) */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col gap-1.5">
            <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-pawsBlue-500" /> Rol Activo (Simulador RBAC)
            </span>
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as any)}
              className="w-full text-xs font-black bg-white border border-slate-200 rounded-xl p-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-pawsBlue-500 cursor-pointer"
            >
              <option value="super_admin">👑 Súper Administrador (Acceso Total)</option>
              <option value="manager">🏬 Gerente de Sucursal</option>
              <option value="vet">🩺 Médico Veterinario</option>
              <option value="driver">🚗 Chofer de Unidad Móvil</option>
            </select>
          </div>

          {/* Navigation Items */}
          <nav className="flex flex-col gap-1.5 overflow-y-auto pr-1 h-[42vh] scrollbar-none">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl font-extrabold text-xs tracking-tight transition-all duration-200 ${
                    isActive
                      ? 'bg-pawsBlue-500 text-white shadow-btn-paws border-b-4 border-pawsBlue-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-white" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Back to Main */}
        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 mt-2">
          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 text-white ${
              activeRole === 'super_admin' ? 'bg-purple-600' : activeRole === 'manager' ? 'bg-pawsBlue-600' : activeRole === 'vet' ? 'bg-emerald-600' : 'bg-amber-600'
            }`}>
              {activeRole === 'driver' ? <Car className="w-5 h-5" /> : <User className="w-5 h-5" />}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-extrabold text-xs text-slate-900 truncate">
                {activeRole === 'super_admin' ? 'Dr. Roberto Silva' : activeRole === 'manager' ? 'Dra. Elena Ramos' : activeRole === 'vet' ? 'Dr. Juan Pérez' : 'Mario López'}
              </span>
              <span className="text-[10px] text-slate-500 font-semibold truncate capitalize">
                {activeRole.replace('_', ' ')}
              </span>
            </div>
          </div>

          <Link href="/">
            <Button3D variant="outline" fullWidth size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
              Menú Principal
            </Button3D>
          </Link>
        </div>
      </aside>

      {/* Main Dashboard Canvas */}
      <main className={`flex-1 min-w-0 bg-[#F8F9FC] overflow-y-auto ${isFleetTrackingScreen ? 'p-0' : 'p-4 md:p-8'}`}>
        {isFleetTrackingScreen ? (
           <div className="w-full h-full">{children}</div>
        ) : (
           <div className="max-w-7xl mx-auto">{children}</div>
        )}
      </main>
    </div>
  );
}

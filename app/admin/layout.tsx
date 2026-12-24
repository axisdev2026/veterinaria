'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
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
  LogOut,
  Menu,
  X,
  User,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Expedientes & Mascotas', href: '/admin/pets', icon: Dog },
    { name: 'Agenda de Citas', href: '/admin/appointments', icon: Calendar },
    { name: 'Ventas & Gastos', href: '/admin/finances', icon: DollarSign },
    { name: 'WhatsApp & Bot IA', href: '/admin/whatsapp', icon: MessageSquare },
    { name: 'Rastreo GPS Visitas', href: '/admin/tracking', icon: Navigation },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row text-slate-800 font-sans">
      {/* Mobile Top Navigation */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex items-center justify-between sticky top-0 z-40 shadow-lg">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow-3d-brand">
            <Stethoscope className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-lg">VetCare Admin</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl bg-slate-800 text-slate-200"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Desktop & Mobile Drawer */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 w-72 bg-slate-900 text-white p-6 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-8">
          {/* Brand */}
          <div className="flex items-center justify-between">
            <Link href="/admin/dashboard" className="flex items-center gap-3 group">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-500 to-brand-400 flex items-center justify-center shadow-3d-brand border-2 border-brand-300 transform group-hover:rotate-6 transition-transform">
                <Stethoscope className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-black text-xl text-white tracking-tight">VetCare</h2>
                <Badge3D variant="emerald" className="text-[10px] py-0 px-2">
                  Panel Clínica
                </Badge3D>
              </div>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl font-bold text-sm transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-3d-brand border-l-4 border-brand-300'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-brand-200" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Sidebar & Logout */}
        <div className="flex flex-col gap-4 border-t border-slate-800 pt-5">
          <div className="flex items-center gap-3 bg-slate-800/80 p-3 rounded-2xl border border-slate-700">
            <div className="w-10 h-10 rounded-xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-bold text-xs text-white truncate">Dr. Roberto Silva</span>
              <span className="text-[11px] text-slate-400">Veterinario Principal</span>
            </div>
          </div>

          <Link href="/">
            <Button3D variant="glass" fullWidth size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
              Volver al Menú Principal
            </Button3D>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 bg-slate-100 p-4 md:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}

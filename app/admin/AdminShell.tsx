'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Badge3D } from '@/components/ui/Badge3D';
import { Button3D } from '@/components/ui/Button3D';
import { createClient } from '@/lib/supabase/client';
import { roleLabel } from '@/lib/operations/api';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import {
  Stethoscope,
  LayoutDashboard,
  Dog,
  Calendar,
  DollarSign,
  MessageSquare,
  Menu,
  X,
  ChevronRight,
  ArrowLeft,
  Building2,
  Map,
  Megaphone,
  LogOut,
  Users,
  ClipboardList,
  ShoppingBag,
} from 'lucide-react';

interface AdminShellProps {
  children: React.ReactNode;
  profile: {
    full_name: string;
    role: string;
    email: string;
    avatar_url: string | null;
  };
}

type NavRole = 'admin' | 'manager' | 'vet' | 'groomer';

export default function AdminShell({ children, profile }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isFleetTrackingScreen = pathname === '/admin/tracking';
  const role = profile.role as NavRole;

  const allNavItems: {
    name: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    roles: NavRole[];
  }[] = [
    { name: 'Dashboard Central', href: '/admin/dashboard', icon: LayoutDashboard, roles: ['admin', 'manager', 'vet', 'groomer'] },
    { name: 'Recursos Humanos', href: '/admin/hr', icon: Users, roles: ['admin', 'manager'] },
    { name: 'Servicios y precios', href: '/admin/services', icon: ClipboardList, roles: ['admin', 'manager'] },
    { name: 'Sucursales & Personal', href: '/admin/branches', icon: Building2, roles: ['admin', 'manager'] },
    { name: 'Expedientes Clínicos', href: '/admin/pets', icon: Dog, roles: ['admin', 'manager', 'vet'] },
    { name: 'Agenda de Citas', href: '/admin/appointments', icon: Calendar, roles: ['admin', 'manager', 'vet', 'groomer'] },
    { name: 'Pedidos y Alertas', href: '/admin/orders', icon: ShoppingBag, roles: ['admin', 'manager', 'vet', 'groomer'] },
    { name: 'Rastreo Flotilla (GPS)', href: '/admin/tracking', icon: Map, roles: ['admin', 'manager'] },
    { name: 'Marketing & Promos', href: '/admin/promotions', icon: Megaphone, roles: ['admin', 'manager'] },
    { name: 'Ventas & Gastos', href: '/admin/finances', icon: DollarSign, roles: ['admin', 'manager'] },
    { name: 'WhatsApp Bot (IA)', href: '/admin/whatsapp', icon: MessageSquare, roles: ['admin'] },
  ];

  const filteredNavItems = allNavItems.filter((item) => item.roles.includes(role));

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  const initials = (profile.full_name || 'Usuario')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const roleColor =
    role === 'admin'
      ? 'bg-purple-600'
      : role === 'manager'
      ? 'bg-pawsBlue-600'
      : role === 'vet'
      ? 'bg-emerald-600'
      : 'bg-amber-600';

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex flex-col md:flex-row text-slate-900 font-sans overflow-hidden">
      <div className="md:hidden bg-white text-slate-900 p-4 flex items-center justify-between sticky top-0 z-50 border-b border-slate-200 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-vetGreen-500 to-vetGreen-600 flex items-center justify-center text-white shadow-sm">
            <Stethoscope className="w-5 h-5" />
          </div>
          <span className="font-black text-lg text-slate-900">VetCare Partner</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationCenter variant="admin" panelSide="right" />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl bg-slate-100 text-slate-700"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      <aside
        className={`fixed md:static inset-y-0 left-0 z-[60] w-72 bg-white text-slate-900 p-6 flex flex-col justify-between border-r border-slate-200/50 transition-transform duration-300 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between">
            <Link href="/admin/dashboard" className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-vetGreen-500 to-vetGreen-600 flex items-center justify-center text-white shadow-btn-green-3d">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-black text-xl text-slate-900 tracking-tight">VetCare</h2>
                <Badge3D variant="green" className="text-[10px] py-0 px-2 mt-0.5">
                  Panel Operativo
                </Badge3D>
              </div>
            </Link>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black shrink-0 text-white ${roleColor}`}>
              {initials || 'U'}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Rol autenticado</span>
              <span className="text-xs font-black text-slate-800 truncate">{roleLabel(role)}</span>
            </div>
            <NotificationCenter variant="admin" panelSide="left" />
          </div>

          <nav className="flex flex-col gap-1.5 overflow-y-auto pr-1 h-[46vh] scrollbar-none">
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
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

        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 mt-2">
          <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="w-10 h-10 rounded-xl object-cover shrink-0"
              />
            ) : (
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black shrink-0 text-white ${roleColor}`}>
                {initials || 'U'}
              </div>
            )}
            <div className="flex flex-col overflow-hidden">
              <span className="font-extrabold text-xs text-slate-900 truncate">{profile.full_name}</span>
              <span className="text-[10px] text-slate-500 font-semibold truncate">{profile.email}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link href="/">
              <Button3D variant="outline" fullWidth size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
                Inicio
              </Button3D>
            </Link>
            <Button3D
              variant="outline"
              fullWidth
              size="sm"
              onClick={handleLogout}
              disabled={loggingOut}
              icon={<LogOut className="w-4 h-4" />}
            >
              Salir
            </Button3D>
          </div>
        </div>
      </aside>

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

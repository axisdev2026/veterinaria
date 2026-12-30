'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { roleLabel } from '@/lib/operations/api';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import {
  Stethoscope,
  LayoutDashboard,
  Dog,
  CalendarDays,
  Wallet,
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
  BellRing,
  Package,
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

interface NavItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: NavRole[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

export default function AdminShell({ children, profile }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isFleetTrackingScreen = pathname === '/admin/tracking';
  const role = profile.role as NavRole;

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        label: 'Día a día',
        items: [
          {
            name: 'Hoy · Recepción',
            href: '/admin/dashboard',
            icon: LayoutDashboard,
            roles: ['admin', 'manager', 'vet', 'groomer'],
          },
          {
            name: 'Agenda de citas',
            href: '/admin/appointments',
            icon: CalendarDays,
            roles: ['admin', 'manager', 'vet', 'groomer'],
          },
          {
            name: 'Pedidos y alertas',
            href: '/admin/orders',
            icon: ShoppingBag,
            roles: ['admin', 'manager', 'vet', 'groomer'],
          },
          {
            name: 'Mapa de flotilla',
            href: '/admin/tracking',
            icon: Map,
            roles: ['admin', 'manager'],
          },
        ],
      },
      {
        label: 'Clínica',
        items: [
          {
            name: 'Pacientes y expedientes',
            href: '/admin/pets',
            icon: Dog,
            roles: ['admin', 'manager', 'vet'],
          },
          {
            name: 'Recordatorios clínicos',
            href: '/admin/reminders',
            icon: BellRing,
            roles: ['admin', 'manager', 'vet'],
          },
        ],
      },
      {
        label: 'Negocio',
        items: [
          {
            name: 'Inventario y tienda',
            href: '/admin/inventory',
            icon: Package,
            roles: ['admin', 'manager'],
          },
          {
            name: 'Caja y cobros',
            href: '/admin/finances',
            icon: Wallet,
            roles: ['admin', 'manager'],
          },
          {
            name: 'Promociones',
            href: '/admin/promotions',
            icon: Megaphone,
            roles: ['admin', 'manager'],
          },
          {
            name: 'Mensajes WhatsApp',
            href: '/admin/whatsapp',
            icon: MessageSquare,
            roles: ['admin'],
          },
        ],
      },
      {
        label: 'Configuración',
        items: [
          {
            name: 'Servicios y precios',
            href: '/admin/services',
            icon: ClipboardList,
            roles: ['admin', 'manager'],
          },
          {
            name: 'Equipo y sucursales',
            href: '/admin/branches',
            icon: Building2,
            roles: ['admin', 'manager'],
          },
          {
            name: 'Recursos humanos',
            href: '/admin/hr',
            icon: Users,
            roles: ['admin', 'manager'],
          },
        ],
      },
    ],
    []
  );

  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0);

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
      : 'bg-amber-500';

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Marca */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between gap-3">
        <Link href="/admin/dashboard" className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pawsBlue-500 to-pawsBlue-600 flex items-center justify-center text-white shadow-btn-paws shrink-0">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-black text-lg text-slate-900 leading-tight tracking-tight">Vet3D</p>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Panel clínica</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="md:hidden w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center"
          aria-label="Cerrar menú"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navegación agrupada */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4 flex flex-col gap-5 scrollbar-none">
        {visibleGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className="px-3 pb-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl font-bold text-[13px] transition-colors ${
                    isActive
                      ? 'bg-pawsBlue-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  {isActive && <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Cuenta */}
      <div className="border-t border-slate-100 p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              className="w-9 h-9 rounded-xl object-cover shrink-0"
            />
          ) : (
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-black shrink-0 text-white text-xs ${roleColor}`}
            >
              {initials || 'U'}
            </div>
          )}
          <div className="flex flex-col min-w-0 flex-1">
            <span className="font-extrabold text-xs text-slate-900 truncate">{profile.full_name}</span>
            <span className="text-[10px] text-slate-500 font-semibold truncate">{roleLabel(role)}</span>
          </div>
          <NotificationCenter variant="admin" panelSide="left" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-black text-slate-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Inicio
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px] font-black text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" /> {loggingOut ? 'Saliendo...' : 'Salir'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen bg-[#F6F7F9] flex text-slate-900 font-sans overflow-hidden">
      {/* Header móvil */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pawsBlue-500 to-pawsBlue-600 flex items-center justify-center text-white shadow-sm">
            <Stethoscope className="w-5 h-5" />
          </div>
          <span className="font-black text-lg text-slate-900">Vet3D</span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationCenter variant="admin" panelSide="right" />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"
            aria-label="Abrir menú"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Fondo del drawer móvil */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden
        />
      )}

      {/* Sidebar escritorio */}
      <aside className="hidden md:flex w-[268px] shrink-0 bg-white border-r border-slate-200 h-screen">
        {sidebarContent}
      </aside>

      {/* Sidebar móvil */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] bg-white border-r border-slate-200 shadow-2xl transition-transform duration-300 md:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Contenido */}
      <main
        className={`flex-1 min-w-0 bg-[#F6F7F9] ${
          isFleetTrackingScreen
            ? 'overflow-hidden p-0 pt-[60px] md:pt-0'
            : 'overflow-y-auto pt-[60px] md:pt-0'
        }`}
      >
        {isFleetTrackingScreen ? (
          <div className="w-full h-full">{children}</div>
        ) : (
          <div className="p-4 md:p-6 lg:p-8 max-w-[1440px] mx-auto">{children}</div>
        )}
      </main>
    </div>
  );
}

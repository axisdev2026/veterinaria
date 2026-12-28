'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Dog,
  CalendarPlus,
  ShoppingBag,
  Navigation,
  MapPin,
  ChevronDown,
  ArrowLeft,
  LogOut,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import NotificationCenter from '@/components/notifications/NotificationCenter';

interface ClientShellProps {
  children: React.ReactNode;
  address: string;
  fullName: string;
  avatarUrl: string | null;
}

export default function ClientShell({ children, address, fullName, avatarUrl }: ClientShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  // Solo la vista de detalle de rastreo usa pantalla completa sin navbar.
  const isTrackingDetail = /^\/client\/tracking\/[^/]+/.test(pathname);

  const mobileNav = [
    { name: 'Inicio', href: '/client/pets', icon: Dog },
    { name: 'Pedir Cita', href: '/client/request-service', icon: CalendarPlus },
    { name: 'Rastreo GPS', href: '/client/tracking', icon: Navigation },
    { name: 'Tienda', href: '/client/shop', icon: ShoppingBag },
  ];

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/auth');
    router.refresh();
  };

  if (isTrackingDetail) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-900 flex justify-center font-sans">
        <div className="w-full max-w-md bg-white min-h-screen flex flex-col relative overflow-hidden">
          {children}
        </div>
      </div>
    );
  }

  const initials = (fullName || 'Cliente')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="min-h-screen bg-[#F0F5FF] text-slate-900 flex justify-center font-sans">
      <div className="w-full max-w-md bg-[#F4F7FE] min-h-screen flex flex-col justify-between shadow-2xl relative pb-24 border-x border-pawsBlue-100">
        <header className="bg-gradient-to-r from-pawsBlue-600 via-pawsBlue-500 to-skyCyan-500 text-white px-5 pt-4 pb-4 sticky top-0 z-40 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={fullName || 'Cliente'}
                className="w-9 h-9 rounded-2xl object-cover shrink-0 border border-white/40"
              />
            ) : (
              <div className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shrink-0 border border-white/30 text-xs font-black">
                {initials || <MapPin className="w-5 h-5" />}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1 text-[10px] font-black uppercase text-sky-100 tracking-wider">
                <span>Dirección de Visita</span>
                <ChevronDown className="w-3 h-3 text-white" />
              </div>
              <span className="text-xs font-black text-white truncate">
                {address || 'Agrega tu dirección en el onboarding'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <NotificationCenter variant="client" panelSide="right" />
            <Link
              href="/"
              className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/30 border border-white/30 transition-all"
              title="Menú principal"
            >
              <ArrowLeft className="w-4.5 h-4.5" />
            </Link>
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              title="Cerrar sesión"
              className="w-9 h-9 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/30 border border-white/30 transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="px-4 py-4 flex-1">{children}</main>

        <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-50 bg-white/95 backdrop-blur-xl border border-pawsBlue-100 p-1.5 rounded-full shadow-2xl flex items-center justify-around">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== '/client/pets' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2 px-4 rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-pawsBlue-500 text-white shadow-paws-blue font-black scale-105'
                    : 'text-slate-400 hover:text-pawsBlue-700 font-bold'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px]">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

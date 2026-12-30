'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Dog,
  CalendarPlus,
  ShoppingBag,
  Navigation,
  MapPin,
  ChevronDown,
  Bell,
  PawPrint,
  UserRound,
} from 'lucide-react';
import NotificationCenter from '@/components/notifications/NotificationCenter';
import { ToastProvider } from '@/components/ui/client/Toast';
import NotificationBridge from '@/components/client/NotificationBridge';

interface ClientShellProps {
  children: React.ReactNode;
  address: string;
  fullName: string;
  avatarUrl: string | null;
}

export default function ClientShell({ children, address, fullName, avatarUrl }: ClientShellProps) {
  const pathname = usePathname();

  const isTrackingDetail = /^\/client\/tracking\/[^/]+/.test(pathname);

  const mobileNav = [
    { name: 'Inicio', href: '/client/pets', icon: Dog },
    { name: 'Agendar', href: '/client/request-service', icon: CalendarPlus },
    { name: 'Rastreo', href: '/client/tracking', icon: Navigation },
    { name: 'Tienda', href: '/client/shop', icon: ShoppingBag },
  ];

  if (isTrackingDetail) {
    return (
      <ToastProvider>
        <NotificationBridge />
        <div className="min-h-screen bg-ink-50 text-ink flex justify-center font-sans">
          <div className="w-full max-w-md bg-white min-h-screen flex flex-col relative overflow-hidden">
            {children}
          </div>
        </div>
      </ToastProvider>
    );
  }

  const initials = (fullName || 'Cliente')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <ToastProvider>
      <NotificationBridge />
      <div className="min-h-screen bg-ink-50 text-ink flex justify-center font-sans">
        <div className="w-full max-w-md bg-canvas min-h-screen flex flex-col shadow-2xl relative border-x border-line">
          {/* Header estilo Rappi: dirección + acciones */}
          <header className="bg-white sticky top-0 z-40 border-b border-line pt-safe">
            <div className="px-4 py-3 flex items-center justify-between gap-3">
              <Link href="/client/pets" className="flex items-center gap-2.5 min-w-0">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={fullName || 'Cliente'}
                    className="w-10 h-10 rounded-2xl object-cover shrink-0 border border-line"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-2xl bg-brand-500 text-white flex items-center justify-center shrink-0 text-xs font-bold shadow-brand">
                    {initials || <PawPrint className="w-5 h-5" />}
                  </div>
                )}
                <div className="flex flex-col min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-ink-400">
                    Entregar en <ChevronDown className="w-3 h-3" />
                  </span>
                  <span className="text-xs font-bold text-ink-900 truncate flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                    {address || 'Agrega tu dirección'}
                  </span>
                </div>
              </Link>

              <div className="flex items-center gap-1.5 shrink-0">
                <NotificationCenter variant="client" panelSide="right" />
                <Link
                  href="/client/profile"
                  title="Mi perfil"
                  className="w-10 h-10 rounded-full bg-canvas text-ink-700 hover:bg-line active:scale-95 flex items-center justify-center transition-all"
                >
                  <UserRound className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </header>

          <main className="px-4 py-4 flex-1 bottom-nav-space">{children}</main>

          {/* Barra inferior estilo Rappi */}
          <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-50 bg-white border-t border-line pb-safe shadow-[0_-8px_24px_-16px_rgba(46,44,54,0.25)]">
            <div className="grid grid-cols-4">
              {mobileNav.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/client/pets' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative flex flex-col items-center justify-center gap-1 py-2.5 transition-colors ${
                      isActive ? 'text-brand-500' : 'text-ink-400 hover:text-ink-700'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-b-full bg-brand-500" />
                    )}
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition ${
                        isActive ? 'bg-brand-50' : ''
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-[10px] font-bold">{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      </div>
    </ToastProvider>
  );
}

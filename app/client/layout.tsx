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
  Search,
  Sparkles,
  ArrowLeft
} from 'lucide-react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const mobileNav = [
    { name: 'Inicio', href: '/client/pets', icon: Dog },
    { name: 'Pedir Cita', href: '/client/request-service', icon: CalendarPlus },
    { name: 'Rastreo GPS', href: '/client/tracking/1', icon: Navigation },
    { name: 'Tienda', href: '/client/shop', icon: ShoppingBag },
  ];

  return (
    <div className="min-h-screen bg-[#F4F5F9] text-slate-900 flex justify-center font-sans">
      {/* Mobile Shell Frame */}
      <div className="w-full max-w-md bg-[#F8F9FD] min-h-screen flex flex-col justify-between shadow-2xl relative pb-24 border-x border-slate-200/60">

        {/* Top Rappi Header: Location & Notifications */}
        <header className="bg-white px-4 pt-3 pb-3 sticky top-0 z-40 border-b border-slate-100 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-rappi-50 text-rappi-500 flex items-center justify-center shrink-0 font-bold border border-rappi-100">
              <MapPin className="w-4.5 h-4.5" />
            </div>
            <div className="flex flex-col min-w-0 cursor-pointer">
              <div className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                <span>Enviar a</span>
                <ChevronDown className="w-3 h-3 text-rappi-500" />
              </div>
              <span className="text-xs font-extrabold text-slate-900 truncate">
                Av. Insurgentes Sur #1204
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link href="/" className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200">
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Main Body */}
        <main className="px-4 py-4 flex-1">{children}</main>

        {/* Floating Bottom Navigation (Native App Style) */}
        <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-50 bg-white/95 backdrop-blur-xl border border-slate-200/80 p-1.5 rounded-full shadow-2xl flex items-center justify-around">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2 px-3.5 rounded-full transition-all duration-200 ${
                  isActive
                    ? 'bg-rappi-500 text-white shadow-rappi-sm font-black scale-105'
                    : 'text-slate-400 hover:text-slate-700 font-bold'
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

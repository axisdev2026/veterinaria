'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Dog,
  CalendarPlus,
  ShoppingBag,
  Navigation,
  HeartHandshake,
  ArrowLeft,
  Sparkles
} from 'lucide-react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const mobileNav = [
    { name: 'Mascotas', href: '/client/pets', icon: Dog },
    { name: 'Pedir Servicio', href: '/client/request-service', icon: CalendarPlus },
    { name: 'Rastreo GPS', href: '/client/tracking/1', icon: Navigation },
    { name: 'Tienda', href: '/client/shop', icon: ShoppingBag },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 flex flex-col justify-between font-sans pb-28 md:pb-8">
      {/* Top Header Bar */}
      <header className="bg-white/90 backdrop-blur-md px-5 py-3.5 sticky top-0 z-40 border-b border-slate-100 flex items-center justify-between shadow-sm">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rappi-500 to-rappi-600 flex items-center justify-center text-white shadow-rappi-sm">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-black text-base text-slate-900 tracking-tight">
              VetCare <span className="text-rappi-500">App</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Modo Cliente</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link href="/">
            <Badge3D variant="slate" icon={<ArrowLeft className="w-3 h-3" />}>
              Inicio
            </Badge3D>
          </Link>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="max-w-3xl mx-auto w-full p-4 md:p-6 flex-1">{children}</main>

      {/* Bottom Floating Navigation (Rappi-style sleek navbar) */}
      <nav className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto bg-white/95 backdrop-blur-xl border border-slate-200/80 p-2 rounded-full shadow-2xl flex items-center justify-around">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-2 px-4 rounded-full transition-all duration-200 ${
                isActive
                  ? 'bg-rappi-500 text-white shadow-rappi-sm font-extrabold scale-105'
                  : 'text-slate-400 hover:text-slate-800 font-bold'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

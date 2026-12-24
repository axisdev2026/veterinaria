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
  User
} from 'lucide-react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const mobileNav = [
    { name: 'Mis Mascotas', href: '/client/pets', icon: Dog },
    { name: 'Pedir Servicio', href: '/client/request-service', icon: CalendarPlus },
    { name: 'Rastreo GPS', href: '/client/tracking/1', icon: Navigation },
    { name: 'Tienda', href: '/client/shop', icon: ShoppingBag },
  ];

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between font-sans pb-24 md:pb-6">
      {/* Top Mobile Bar */}
      <header className="bg-slate-900/90 backdrop-blur-md p-4 sticky top-0 z-40 border-b border-slate-800 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center shadow-3d-blue">
            <HeartHandshake className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-base text-white tracking-tight">VetCare App</h1>
            <p className="text-[10px] text-sky-400 font-semibold">Portal del Cliente</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link href="/">
            <Badge3D variant="slate" icon={<ArrowLeft className="w-3 h-3" />}>
              Menú Principal
            </Badge3D>
          </Link>
        </div>
      </header>

      {/* Main Page Body */}
      <main className="max-w-4xl mx-auto w-full p-4 md:p-6 flex-1">{children}</main>

      {/* Bottom Floating Navigation (Mobile Native Feel) */}
      <nav className="fixed bottom-3 left-4 right-4 z-50 max-w-lg mx-auto bg-slate-950/90 backdrop-blur-lg border border-slate-800 p-2 rounded-3xl shadow-3d-lg flex items-center justify-around">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-2xl transition-all ${
                isActive
                  ? 'bg-gradient-to-b from-sky-500 to-sky-600 text-white shadow-3d-blue font-extrabold scale-105'
                  : 'text-slate-400 hover:text-white font-medium'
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

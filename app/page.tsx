'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { createClient } from '@/lib/supabase/client';
import { getRoleHome, isUserRole } from '@/lib/auth/roles';
import {
  Stethoscope,
  HeartHandshake,
  MessageSquare,
  Navigation,
  Sparkles,
  Dog,
  Cat,
  ShoppingBag,
  Calendar,
  ShieldCheck,
  Zap,
  ArrowRight,
  Car,
  LogIn,
  LogOut,
  LayoutDashboard,
  MapPin,
} from 'lucide-react';

interface SessionInfo {
  name: string;
  role: string;
}

export default function Home() {
  const router = useRouter();
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, role')
          .eq('id', user.id)
          .maybeSingle();
        if (active && profile && isUserRole(profile.role)) {
          setSession({ name: profile.full_name ?? '', role: profile.role });
        }
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setSession(null);
    router.refresh();
  };

  const roleHome = session ? getRoleHome(session.role) : '/auth';

  return (
    <div className="min-h-screen bg-[#F0F5FF] text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Soft Ambient Glow */}
      <div className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] bg-pawsBlue-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] bg-sky-400/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-5 max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-3 z-10 bg-white/80 backdrop-blur-md border-b border-pawsBlue-100 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-pawsBlue-600 to-pawsBlue-500 flex items-center justify-center text-white shadow-btn-paws">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight text-slate-900">
              VetCare <span className="text-pawsBlue-500">Paws 3D</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Sistema Web & Móvil Veterinario</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!checking && session ? (
            <>
              <Badge3D variant="green" className="px-3 py-1.5">
                {session.name || 'Sesión activa'} · {session.role === 'driver' ? 'Chofer' : session.role === 'client' ? 'Cliente' : 'Personal'}
              </Badge3D>
              <Link href={roleHome}>
                <Button3D variant="blue" size="sm" icon={<LayoutDashboard className="w-4 h-4" />}>
                  Ir a mi panel
                </Button3D>
              </Link>
              <Button3D variant="outline" size="sm" onClick={() => void handleLogout()} icon={<LogOut className="w-4 h-4" />}>
                Salir
              </Button3D>
            </>
          ) : !checking ? (
            <Link href="/auth">
              <Button3D variant="blue" size="sm" icon={<LogIn className="w-4 h-4" />}>
                Iniciar sesión
              </Button3D>
            </Link>
          ) : null}
        </div>
      </header>

      {/* Hero Content */}
      <main className="max-w-6xl mx-auto px-6 py-10 w-full z-10 flex flex-col items-center justify-center gap-10 my-auto">
        <div className="text-center max-w-3xl flex flex-col items-center gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Badge3D variant="blue" className="px-4 py-1.5 text-xs font-black" icon={<Sparkles className="w-4 h-4" />}>
              Diseño Paws Pet Shop & Care
            </Badge3D>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-6xl font-black tracking-tight leading-none text-slate-900"
          >
            Gestión de Mascotas & Servicios a Domicilio
          </motion.h2>

          <p className="text-slate-600 text-base md:text-lg max-w-2xl font-semibold leading-relaxed">
            Agenda citas reales, sigue al chofer con rastreo GPS en tiempo real, consulta el carnet médico de tu mascota y administra la clínica desde un solo lugar.
          </p>
        </div>

        {/* 3 Role Portals */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full max-w-6xl">
          {/* Card 1: App del Cliente */}
          <Link href="/client/pets" className="group">
            <Card3D className="bg-white border-2 border-pawsBlue-100 hover:border-pawsBlue-500 p-6 flex flex-col justify-between h-full shadow-paws-card group-hover:shadow-btn-paws transition-all rounded-[32px]">
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-3xl bg-pawsBlue-50 border-2 border-pawsBlue-100 flex items-center justify-center text-pawsBlue-600 shadow-sm">
                    <HeartHandshake className="w-7 h-7" />
                  </div>
                  <Badge3D variant="blue" className="px-3 py-1">Cliente</Badge3D>
                </div>

                <div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                    App Móvil Paws
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Carnet digital, solicitud de servicio a domicilio con cotización y rastreo del chofer en vivo.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-extrabold text-slate-700">
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-2.5 rounded-2xl border border-pawsBlue-100">
                    <Dog className="w-4 h-4 text-pawsBlue-600 shrink-0" /> Mis mascotas
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-2.5 rounded-2xl border border-pawsBlue-100">
                    <Navigation className="w-4 h-4 text-pawsBlue-600 shrink-0" /> Rastreo GPS
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-2.5 rounded-2xl border border-pawsBlue-100">
                    <ShoppingBag className="w-4 h-4 text-pawsBlue-600 shrink-0" /> Tienda Paws
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-2.5 rounded-2xl border border-pawsBlue-100">
                    <Calendar className="w-4 h-4 text-pawsBlue-600 shrink-0" /> Agendar cita
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Button3D variant="blue" fullWidth size="md" icon={<ArrowRight className="w-5 h-5" />}>
                  Entrar como cliente
                </Button3D>
              </div>
            </Card3D>
          </Link>

          {/* Card 2: Panel de la Clínica */}
          <Link href="/admin/dashboard" className="group">
            <Card3D className="bg-white border-2 border-slate-200 hover:border-pawsBlue-500 p-6 flex flex-col justify-between h-full shadow-paws-card group-hover:shadow-btn-paws transition-all rounded-[32px]">
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-3xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center text-slate-900 shadow-sm">
                    <Stethoscope className="w-7 h-7" />
                  </div>
                  <Badge3D variant="slate" className="px-3 py-1">Personal clínico</Badge3D>
                </div>

                <div>
                  <h3 className="text-xl font-black text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                    Panel de Administración
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Agenda de citas, expedientes médicos, inventario, ventas, sucursales y promociones.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-extrabold text-slate-700">
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                    <Cat className="w-4 h-4 text-slate-700 shrink-0" /> Expedientes
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                    <Calendar className="w-4 h-4 text-slate-700 shrink-0" /> Citas
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                    <MessageSquare className="w-4 h-4 text-slate-700 shrink-0" /> Promociones
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-100">
                    <ShieldCheck className="w-4 h-4 text-slate-700 shrink-0" /> Ventas
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Button3D variant="dark" fullWidth size="md" icon={<Stethoscope className="w-5 h-5" />}>
                  Entrar al panel clínico
                </Button3D>
              </div>
            </Card3D>
          </Link>

          {/* Card 3: Chofer */}
          <Link href="/driver" className="group">
            <Card3D className="bg-slate-950 text-white border-2 border-slate-800 hover:border-cyan-400 p-6 flex flex-col justify-between h-full transition-all rounded-[32px]">
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-3xl bg-cyan-500/10 border-2 border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-sm">
                    <Car className="w-7 h-7" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                    Chofer
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-black text-white group-hover:text-cyan-300 transition-colors">
                    Unidad Móvil
                  </h3>
                  <p className="text-slate-400 text-sm mt-2 font-medium leading-relaxed">
                    Recibe traslados asignados, avanza el estado del servicio y comparte tu ubicación GPS en vivo.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-extrabold text-slate-300">
                  <div className="flex items-center gap-2 bg-slate-900 p-2.5 rounded-2xl border border-slate-800">
                    <MapPin className="w-4 h-4 text-cyan-400 shrink-0" /> Ruta asignada
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900 p-2.5 rounded-2xl border border-slate-800">
                    <Navigation className="w-4 h-4 text-cyan-400 shrink-0" /> GPS en vivo
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900 p-2.5 rounded-2xl border border-slate-800">
                    <Dog className="w-4 h-4 text-cyan-400 shrink-0" /> Mascota
                  </div>
                  <div className="flex items-center gap-2 bg-slate-900 p-2.5 rounded-2xl border border-slate-800">
                    <Zap className="w-4 h-4 text-cyan-400 shrink-0" /> Estados
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <Button3D variant="uber" fullWidth size="md" icon={<Car className="w-5 h-5" />}>
                  Entrar como chofer
                </Button3D>
              </div>
            </Card3D>
          </Link>
        </div>

        <p className="text-[11px] font-bold text-slate-400 text-center max-w-2xl">
          Cada persona entra con su cuenta y el sistema la dirige automáticamente a su panel según su rol (cliente, veterinario, gerente, administrador o chofer).
        </p>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 max-w-7xl mx-auto w-full text-center text-xs text-slate-400 font-bold z-10 border-t border-pawsBlue-100">
        VetCare Paws App © 2026 — Datos reales en Supabase con actualización en tiempo real
      </footer>
    </div>
  );
}

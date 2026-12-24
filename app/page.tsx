'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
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
  ArrowRight
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F0F5FF] text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Soft Ambient Glow */}
      <div className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] bg-pawsBlue-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] bg-sky-400/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between z-10 bg-white/80 backdrop-blur-md border-b border-pawsBlue-100 sticky top-0">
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
          <Badge3D variant="blue" icon={<Zap className="w-3.5 h-3.5" />}>
            Royal Blue Theme
          </Badge3D>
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
            Plataforma en azul real y blanco con fotografía sin bordes, carnet médico, rastreo GPS en tiempo real y bot de WhatsApp con IA.
          </p>
        </div>

        {/* 2 Main Portals Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          {/* Card 1: App del Cliente */}
          <Link href="/client/pets" className="group">
            <Card3D className="bg-white border-2 border-pawsBlue-100 hover:border-pawsBlue-500 p-8 flex flex-col justify-between h-full shadow-paws-card group-hover:shadow-btn-paws transition-all rounded-[32px]">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-16 h-16 rounded-3xl bg-pawsBlue-50 border-2 border-pawsBlue-100 flex items-center justify-center text-pawsBlue-600 shadow-sm">
                    <HeartHandshake className="w-8 h-8" />
                  </div>
                  <Badge3D variant="blue" className="px-3 py-1">App del Cliente</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                    App Móvil Paws (Cliente)
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Fotografía de mascotas sin bordes, carnet digital de vacunas, solicitud a domicilio con cotización en vivo y rastreo GPS.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-extrabold text-slate-700 pt-2">
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-3 rounded-2xl border border-pawsBlue-100">
                    <Dog className="w-4 h-4 text-pawsBlue-600" /> Sin bordes en fotos
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-3 rounded-2xl border border-pawsBlue-100">
                    <Navigation className="w-4 h-4 text-pawsBlue-600" /> Rastreo GPS
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-3 rounded-2xl border border-pawsBlue-100">
                    <ShoppingBag className="w-4 h-4 text-pawsBlue-600" /> Tienda Paws
                  </div>
                  <div className="flex items-center gap-2 bg-pawsBlue-50/60 p-3 rounded-2xl border border-pawsBlue-100">
                    <Zap className="w-4 h-4 text-pawsBlue-600" /> Azul & Blanco
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="blue" fullWidth size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                  Entrar a la App del Cliente
                </Button3D>
              </div>
            </Card3D>
          </Link>

          {/* Card 2: Panel de la Clínica */}
          <Link href="/admin/dashboard" className="group">
            <Card3D className="bg-white border-2 border-pawsBlue-100 hover:border-pawsBlue-500 p-8 flex flex-col justify-between h-full shadow-paws-card group-hover:shadow-btn-paws transition-all rounded-[32px]">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-16 h-16 rounded-3xl bg-slate-100 border-2 border-slate-200 flex items-center justify-center text-slate-900 shadow-sm">
                    <Stethoscope className="w-8 h-8" />
                  </div>
                  <Badge3D variant="slate" className="px-3 py-1">Panel de la Clínica</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                    Panel de Administración
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Expedientes médicos, punto de venta de mostrador, inventario, finanzas y campañas masivas de WhatsApp con IA.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-extrabold text-slate-700 pt-2">
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Cat className="w-4 h-4 text-slate-700" /> Expedientes
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Calendar className="w-4 h-4 text-slate-700" /> Citas & Domicilio
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <MessageSquare className="w-4 h-4 text-slate-700" /> WhatsApp + IA
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <ShieldCheck className="w-4 h-4 text-slate-700" /> Ventas & Gastos
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="dark" fullWidth size="lg" icon={<Stethoscope className="w-5 h-5" />}>
                  Entrar al Panel de Clínica
                </Button3D>
              </div>
            </Card3D>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 max-w-7xl mx-auto w-full text-center text-xs text-slate-400 font-bold z-10 border-t border-pawsBlue-100">
        VetCare Paws App © 2026 — Inspirado en Envato Paws Mobile Kit (Azul & Blanco)
      </footer>
    </div>
  );
}

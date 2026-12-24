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
  Clock,
  ShieldCheck,
  ChevronRight,
  Zap,
  ArrowRight
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8F9FC] text-slate-900 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Soft Decorative Ambient Gradients */}
      <div className="absolute top-[-15%] left-[-10%] w-[600px] h-[600px] bg-rappi-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[600px] h-[600px] bg-vetGreen-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header Bar */}
      <header className="px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between z-10 bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-rappi-500 to-rappi-600 flex items-center justify-center text-white shadow-rappi-sm">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight text-slate-900">
              VetCare <span className="text-rappi-500">SuperApp</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">Servicio Veterinario Express 3D</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge3D variant="rappi" icon={<Zap className="w-3.5 h-3.5" />}>
            En Vivo 24/7
          </Badge3D>
        </div>
      </header>

      {/* Hero Content */}
      <main className="max-w-6xl mx-auto px-6 py-10 w-full z-10 flex flex-col items-center justify-center gap-10 my-auto">
        {/* Title & Rappi Banner */}
        <div className="text-center max-w-3xl flex flex-col items-center gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            <Badge3D variant="green" className="px-4 py-1.5 text-xs font-black" icon={<Sparkles className="w-4 h-4" />}>
              La App #1 para Mascotas & Clínicas
            </Badge3D>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl sm:text-6xl font-black tracking-tight leading-none text-slate-900"
          >
            Todo para tu Mascota al Estilo <span className="text-rappi-500">Rappi</span>
          </motion.h2>

          <p className="text-slate-600 text-base md:text-lg max-w-2xl font-medium leading-relaxed">
            Consultas a domicilio con rastreo en vivo, carnet digital, bot de WhatsApp con IA y control total para la clínica en tiempo real.
          </p>
        </div>

        {/* Rappi Style 2 Main Portals Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          {/* Card 1: App del Cliente (Rappi Style) */}
          <Link href="/client/pets" className="group">
            <Card3D className="bg-white border-2 border-slate-100 hover:border-rappi-500/40 p-8 flex flex-col justify-between h-full shadow-clean-card group-hover:shadow-rappi-md transition-all rounded-[32px]">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-16 h-16 rounded-3xl bg-rappi-50 border-2 border-rappi-100 flex items-center justify-center text-rappi-500 shadow-rappi-sm">
                    <HeartHandshake className="w-8 h-8" />
                  </div>
                  <Badge3D variant="rappi" className="px-3 py-1">App del Cliente</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-slate-900 group-hover:text-rappi-500 transition-colors">
                    Cliente / Dueños de Mascotas
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Pide baño o consulta a domicilio, cotiza al instante sin sorpresas, sigue la ruta del veterinario en vivo y compra productos.
                  </p>
                </div>

                {/* Categories Pills */}
                <div className="grid grid-cols-2 gap-2 text-xs font-extrabold text-slate-700 pt-2">
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Dog className="w-4 h-4 text-rappi-500" /> Carnet Digital
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Navigation className="w-4 h-4 text-vetGreen-600" /> Rastreo en Vivo
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <ShoppingBag className="w-4 h-4 text-amber-500" /> Tienda & Alimentos
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Zap className="w-4 h-4 text-purple-500" /> Precios Claros
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="rappi" fullWidth size="lg" icon={<ArrowRight className="w-5 h-5" />}>
                  Entrar a la App del Cliente
                </Button3D>
              </div>
            </Card3D>
          </Link>

          {/* Card 2: Panel de la Clínica */}
          <Link href="/admin/dashboard" className="group">
            <Card3D className="bg-white border-2 border-slate-100 hover:border-vetGreen-500/40 p-8 flex flex-col justify-between h-full shadow-clean-card group-hover:shadow-clean-3d transition-all rounded-[32px]">
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-16 h-16 rounded-3xl bg-emerald-50 border-2 border-emerald-100 flex items-center justify-center text-vetGreen-600 shadow-sm">
                    <Stethoscope className="w-8 h-8" />
                  </div>
                  <Badge3D variant="green" className="px-3 py-1">Panel de la Clínica</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-black text-slate-900 group-hover:text-vetGreen-600 transition-colors">
                    Administración & Veterinarios
                  </h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed">
                    Gestiona expedientes médicos con fotos, citas, punto de venta de mostrador, control de gastos y campañas masivas por WhatsApp.
                  </p>
                </div>

                {/* Features Pills */}
                <div className="grid grid-cols-2 gap-2 text-xs font-extrabold text-slate-700 pt-2">
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Cat className="w-4 h-4 text-vetGreen-600" /> Expedientes Clínicos
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <Calendar className="w-4 h-4 text-sky-500" /> Agenda Domicilios
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <MessageSquare className="w-4 h-4 text-purple-500" /> Bot IA WhatsApp
                  </div>
                  <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Ventas & Gastos
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="green" fullWidth size="lg" icon={<Stethoscope className="w-5 h-5" />}>
                  Entrar al Panel de Clínica
                </Button3D>
              </div>
            </Card3D>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 max-w-7xl mx-auto w-full text-center text-xs text-slate-400 font-bold z-10 border-t border-slate-200/60">
        VetCare SuperApp © 2026 — Experiencia de Servicio Veterinario en Tiempo Real
      </footer>
    </div>
  );
}

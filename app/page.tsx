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
  ShieldCheck,
  Sparkles,
  Dog,
  Cat,
  ShoppingBag,
  Calendar,
  DollarSign,
  Smartphone
} from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white flex flex-col justify-between relative overflow-hidden">
      {/* Background 3D Glowing Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-brand-500/20 rounded-full blur-[120px] pointer-events-none animate-float" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-sky-500/20 rounded-full blur-[120px] pointer-events-none animate-float" style={{ animationDelay: '2s' }} />

      {/* Header */}
      <header className="px-6 py-5 max-w-7xl mx-auto w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-500 to-brand-400 flex items-center justify-center shadow-3d-brand border-2 border-brand-300">
            <Stethoscope className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-brand-300 bg-clip-text text-transparent">
              VetCare 3D
            </h1>
            <p className="text-xs text-brand-400 font-semibold">Sistema Web & Móvil Veterinario</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge3D variant="emerald" icon={<Sparkles className="w-3.5 h-3.5" />}>
            PWA / Ready
          </Badge3D>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8 w-full z-10 flex flex-col items-center justify-center gap-10 my-auto">
        {/* Title */}
        <div className="text-center max-w-3xl flex flex-col items-center gap-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Badge3D variant="purple" className="px-4 py-1.5 text-sm" icon={<ShieldCheck className="w-4 h-4" />}>
              Plataforma 3D Integral
            </Badge3D>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-4xl md:text-6xl font-black tracking-tight leading-tight"
          >
            Gestión Inteligente de Tu Clínica y Atención Total a tus Clientes
          </motion.h2>

          <p className="text-slate-300 text-base md:text-lg max-w-2xl font-medium">
            Control de citas, expedientes con foto, consultas, inventario, seguimiento GPS en tiempo real para visitas a domicilio y bot de WhatsApp masivo con IA.
          </p>
        </div>

        {/* Portal Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
          {/* Card 1: Portal de la Clínica */}
          <Link href="/admin/dashboard" className="group">
            <Card3D
              glass={false}
              depth="lg"
              className="bg-gradient-to-br from-slate-800/90 to-slate-900/95 border-brand-500/30 hover:border-brand-400 p-8 flex flex-col justify-between h-full group-hover:shadow-3d-brand transition-all"
            >
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-white shadow-3d-brand">
                    <Stethoscope className="w-7 h-7" />
                  </div>
                  <Badge3D variant="emerald">Personal de Clínica</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-white group-hover:text-brand-300 transition-colors">
                    Panel de Control Veterinario
                  </h3>
                  <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                    Administra expedientes clínicos con fotografías, consultas, medicamentos, inventario, ventas del día, monitoreo de rutas GPS y campañas de WhatsApp con IA.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-300 pt-2">
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <Dog className="w-4 h-4 text-brand-400" /> Expedientes Clínicos
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <Calendar className="w-4 h-4 text-sky-400" /> Citas & Domicilio
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <DollarSign className="w-4 h-4 text-emerald-400" /> Ventas & Gastos
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <MessageSquare className="w-4 h-4 text-purple-400" /> WhatsApp + IA
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="brand" fullWidth size="lg" icon={<Stethoscope className="w-5 h-5" />}>
                  Ingresar al Panel de Clínica
                </Button3D>
              </div>
            </Card3D>
          </Link>

          {/* Card 2: App del Cliente */}
          <Link href="/client/pets" className="group">
            <Card3D
              glass={false}
              depth="lg"
              className="bg-gradient-to-br from-slate-800/90 to-slate-900/95 border-sky-500/30 hover:border-sky-400 p-8 flex flex-col justify-between h-full group-hover:shadow-3d-blue transition-all"
            >
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center text-white shadow-3d-blue">
                    <HeartHandshake className="w-7 h-7" />
                  </div>
                  <Badge3D variant="blue">Dueños de Mascotas</Badge3D>
                </div>

                <div>
                  <h3 className="text-2xl font-extrabold text-white group-hover:text-sky-300 transition-colors">
                    App Móvil del Cliente (PWA)
                  </h3>
                  <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                    Visualiza el estado de tus mascotas, consultas, recetas activas, solicita servicios a domicilio con cotización en vivo y sigue la ruta del veterinario en mapa GPS.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-300 pt-2">
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <Cat className="w-4 h-4 text-sky-400" /> Carnet de Mascotas
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <Navigation className="w-4 h-4 text-emerald-400" /> Rastreo GPS Vivo
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <ShoppingBag className="w-4 h-4 text-amber-400" /> Tienda Online
                  </div>
                  <div className="flex items-center gap-2 bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                    <Smartphone className="w-4 h-4 text-purple-400" /> Instalable en Móvil
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Button3D variant="blue" fullWidth size="lg" icon={<HeartHandshake className="w-5 h-5" />}>
                  Ingresar a la App del Cliente
                </Button3D>
              </div>
            </Card3D>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="px-6 py-4 max-w-7xl mx-auto w-full text-center text-xs text-slate-400 z-10 border-t border-slate-800/60">
        VetCare 3D App © 2026 — Desarrollado para Clínicas Veterinarias Modernas
      </footer>
    </div>
  );
}

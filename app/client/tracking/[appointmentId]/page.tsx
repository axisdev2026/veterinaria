'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Navigation,
  Clock,
  Phone,
  CheckCircle2,
  MapPin,
  Dog,
  Sparkles,
  ShieldCheck,
  ChevronLeft
} from 'lucide-react';

export default function ClientTrackingPage() {
  const [progress, setProgress] = useState(45);

  // Auto increment GPS simulation
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 90 ? prev + 5 : 90));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Navigation className="w-7 h-7 text-sky-400 animate-pulse" /> Rastreo en Vivo
          </h1>
          <p className="text-slate-400 text-xs md:text-sm font-medium mt-1">
            Sigue la posición exacta del vehículo de la veterinaria en tiempo real.
          </p>
        </div>

        <Badge3D variant="blue" icon={<Sparkles className="w-3.5 h-3.5" />}>
          GPS Vivo / Supabase
        </Badge3D>
      </div>

      {/* Map Card */}
      <Card3D depth="lg" glass={false} className="bg-slate-900 border-slate-700 p-0 overflow-hidden min-h-[400px] relative flex flex-col justify-between">
        {/* Top Status Banner */}
        <div className="p-4 bg-slate-950/80 backdrop-blur-md z-10 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full bg-sky-400 animate-ping" />
            <span className="font-extrabold text-xs md:text-sm text-white">El Veterinario va en camino a tu domicilio</span>
          </div>
          <Badge3D variant="amber">En Trayecto</Badge3D>
        </div>

        {/* Map Canvas Visualizer */}
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-900 flex items-center justify-center">
          {/* Track Line */}
          <div className="absolute w-[80%] h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-sky-500 via-brand-400 to-emerald-400 transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Start Clinic Pin */}
          <div className="absolute left-[8%] flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-2xl bg-slate-800 text-white flex items-center justify-center font-bold shadow-3d-sm">
              🏥
            </div>
            <span className="text-[10px] font-extrabold text-slate-400">Veterinaria</span>
          </div>

          {/* Vehicle Moving Marker */}
          <div
            className="absolute flex flex-col items-center gap-1 transition-all duration-700 z-20"
            style={{ left: `${progress}%`, transform: 'translateX(-50%)' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold shadow-3d-blue animate-bounce">
              🚗
            </div>
            <span className="text-[10px] font-black text-sky-300 bg-slate-950 px-2 py-0.5 rounded-lg border border-sky-400/60">
              Dr. Roberto (Veterinario)
            </span>
          </div>

          {/* Client Destination Pin */}
          <div className="absolute right-[8%] flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-3d-amber">
              🏡
            </div>
            <span className="text-[10px] font-extrabold text-amber-400">Tu Domicilio</span>
          </div>
        </div>

        {/* Bottom ETA overlay */}
        <div className="p-4 bg-slate-950/90 backdrop-blur-md z-10 flex items-center justify-between border-t border-slate-800">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-sky-400" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Tiempo Estimado</span>
              <span className="text-sm font-black text-white">Llega en ~{Math.max(12 - Math.floor(progress / 10), 2)} minutos</span>
            </div>
          </div>
        </div>
      </Card3D>

      {/* Driver / Vet Info Card */}
      <Card3D depth="md" glass={false} className="bg-slate-800/90 border-slate-700 p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/20 text-sky-400 font-bold flex items-center justify-center border border-sky-400/40">
              🩺
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">Dr. Roberto Silva</h3>
              <p className="text-xs text-slate-300 font-medium">Médico Veterinario Zootecnista</p>
            </div>
          </div>

          <a href="tel:+525512345678">
            <Button3D variant="blue" size="sm" icon={<Phone className="w-4 h-4" />}>
              Llamar
            </Button3D>
          </a>
        </div>

        <div className="bg-slate-900/60 p-3.5 rounded-2xl border border-slate-700 text-xs text-slate-300 flex items-center justify-between">
          <span className="font-semibold">Mascota atendida: Max (Golden)</span>
          <span className="font-bold text-emerald-400">Baño & Vacuna</span>
        </div>
      </Card3D>
    </div>
  );
}

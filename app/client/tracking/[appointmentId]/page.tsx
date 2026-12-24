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
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Navigation className="w-7 h-7 text-rappi-500 animate-pulse" /> Rastreo en Vivo (Estilo Rappi)
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-medium mt-1">
            Ubicación en tiempo real del vehículo de la veterinaria en camino.
          </p>
        </div>

        <Badge3D variant="rappi" icon={<Sparkles className="w-3.5 h-3.5" />}>
          GPS Realtime
        </Badge3D>
      </div>

      {/* Rappi-style Live Map Card */}
      <Card3D className="bg-slate-900 text-white p-0 overflow-hidden min-h-[420px] relative flex flex-col justify-between rounded-[32px] shadow-2xl">
        {/* Top Status Banner */}
        <div className="p-4 bg-slate-950/90 backdrop-blur-md z-10 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-3.5 h-3.5 rounded-full bg-rappi-500 animate-ping" />
            <span className="font-extrabold text-xs md:text-sm text-white">Veterinario en camino a tu casa</span>
          </div>
          <Badge3D variant="rappi">En Trayecto</Badge3D>
        </div>

        {/* Simulated Interactive Map */}
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px] bg-slate-900 flex items-center justify-center">
          {/* Route Line */}
          <div className="absolute w-[80%] h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div
              className="h-full bg-gradient-to-r from-rappi-500 via-amber-400 to-emerald-400 transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Clinic Pin */}
          <div className="absolute left-[8%] flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-2xl bg-slate-800 text-white flex items-center justify-center font-bold shadow-sm">
              🏥
            </div>
            <span className="text-[10px] font-extrabold text-slate-400">Clínica</span>
          </div>

          {/* Vehicle Driver Marker */}
          <div
            className="absolute flex flex-col items-center gap-1 transition-all duration-700 z-20"
            style={{ left: `${progress}%`, transform: 'translateX(-50%)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-rappi-500 text-white flex items-center justify-center font-bold shadow-rappi-md animate-bounce">
              🚗
            </div>
            <span className="text-[11px] font-black text-white bg-slate-950 px-2.5 py-1 rounded-full border border-rappi-500">
              Dr. Roberto (Vet)
            </span>
          </div>

          {/* Destination Home Pin */}
          <div className="absolute right-[8%] flex flex-col items-center gap-1">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-sm">
              🏡
            </div>
            <span className="text-[10px] font-extrabold text-amber-400">Tu Casa</span>
          </div>
        </div>

        {/* Bottom ETA Banner */}
        <div className="p-4 bg-slate-950/95 backdrop-blur-md z-10 flex items-center justify-between border-t border-slate-800">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-rappi-500" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Tiempo Estimado (ETA)</span>
              <span className="text-sm font-black text-white">Llega en ~{Math.max(12 - Math.floor(progress / 10), 2)} minutos</span>
            </div>
          </div>
        </div>
      </Card3D>

      {/* Driver Info Card */}
      <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-4 rounded-[28px] shadow-clean-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-rappi-50 text-rappi-500 font-bold flex items-center justify-center border border-rappi-100 shadow-sm">
              🩺
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900">Dr. Roberto Silva</h3>
              <p className="text-xs text-slate-500 font-bold">Médico Veterinario Asignado</p>
            </div>
          </div>

          <a href="tel:+525512345678">
            <Button3D variant="rappi" size="sm" icon={<Phone className="w-4 h-4" />}>
              Llamar
            </Button3D>
          </a>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-700 flex items-center justify-between font-bold">
          <span>Mascota: Max (Golden)</span>
          <span className="text-vetGreen-600">Baño & Vacuna</span>
        </div>
      </Card3D>
    </div>
  );
}

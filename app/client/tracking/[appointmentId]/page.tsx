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
  Sparkles,
  MapPin,
  ChevronLeft,
  Calendar,
  MessageCircle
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
    <div className="flex flex-col gap-6 font-sans">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Navigation className="w-6 h-6 text-pawsBlue-500 animate-pulse" /> Rastreo de Servicio
          </h1>
          <p className="text-slate-500 text-xs font-semibold mt-0.5">
            Mié 29 Jul • 16:30 - 17:30
          </p>
        </div>
        <Badge3D variant="blue" icon={<Sparkles className="w-3 h-3" />}>
          Live GPS
        </Badge3D>
      </div>

      {/* Live Map Card (Envato Style) */}
      <Card3D className="bg-slate-900 text-white p-0 overflow-hidden min-h-[360px] relative flex flex-col justify-between rounded-[32px] shadow-paws-card">

        {/* Top Floating Status */}
        <div className="absolute top-4 left-4 right-4 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl z-10 flex items-center justify-between border border-white/20 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span className="font-black text-xs text-white uppercase tracking-wider">ETA: 12 min</span>
          </div>
          <span className="text-[10px] font-bold text-slate-300">2.4 km de distancia</span>
        </div>

        {/* Map Background */}
        <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:18px_18px] bg-slate-900 flex items-center justify-center">
          {/* Route Line */}
          <div className="absolute w-[80%] h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
            <div
              className="h-full bg-gradient-to-r from-pawsBlue-500 via-sky-400 to-emerald-400 transition-all duration-700"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Vehicle Marker */}
          <div
            className="absolute flex flex-col items-center gap-1 transition-all duration-700 z-20"
            style={{ left: `${progress}%`, transform: 'translateX(-50%)' }}
          >
            <div className="w-12 h-12 rounded-2xl bg-pawsBlue-500 text-white flex items-center justify-center font-bold shadow-btn-paws animate-bounce border-2 border-white/20">
              🚗
            </div>
          </div>
        </div>

        {/* Bottom Destination Overlay */}
        <div className="absolute bottom-4 left-4 right-4 bg-slate-950/90 backdrop-blur-md p-3 rounded-2xl z-10 flex items-center justify-between border border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
              <MapPin className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Destino</span>
              <span className="text-xs font-bold text-white truncate max-w-[150px] block">Av. Insurgentes Sur #1204</span>
            </div>
          </div>
          <span className="text-[10px] font-bold bg-slate-800 text-slate-300 px-2 py-1 rounded-lg">Editar</span>
        </div>
      </Card3D>

      {/* Timeline & Vet Details Card (Envato Style) */}
      <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-6 rounded-[32px] shadow-clean-card">

        {/* Vet Info Row */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-12 h-12 rounded-full object-cover border-2 border-slate-200 shadow-sm" />
            <div>
              <h3 className="font-black text-sm text-slate-900">Dr. Roberto Silva</h3>
              <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 mt-0.5">
                <span>Placas: JX-1920</span> • <span className="text-amber-500 flex items-center gap-0.5">★ 4.9</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-full bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-200 hover:bg-slate-100 transition-colors">
              <MessageCircle className="w-4 h-4" />
            </button>
            <a href="tel:+525512345678" className="w-9 h-9 rounded-full bg-pawsBlue-50 flex items-center justify-center text-pawsBlue-600 border border-pawsBlue-200 hover:bg-pawsBlue-100 transition-colors">
              <Phone className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Vertical Timeline Status */}
        <div className="flex flex-col gap-4 relative">

          {/* Vertical Track Line */}
          <div className="absolute left-2.5 top-3 bottom-4 w-0.5 bg-slate-100 z-0" />

          <div className="flex items-start gap-4 relative z-10">
            <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 mt-0.5 border-2 border-white shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
            </div>
            <div className="flex flex-col w-full">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-slate-900">Reserva Confirmada</span>
                <span className="text-[10px] font-bold text-slate-400">16:02</span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-4 relative z-10">
            <div className="w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0 mt-0.5 border-2 border-white shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
            </div>
            <div className="flex flex-col w-full">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-slate-900">Veterinario Asignado</span>
                <span className="text-[10px] font-bold text-slate-400">16:14</span>
              </div>
              <span className="text-[10px] font-bold text-slate-500 mt-0.5">Dr. Roberto Silva preparado desde Clínica.</span>
            </div>
          </div>

          <div className="flex items-start gap-4 relative z-10">
            <div className="w-5 h-5 rounded-full bg-pawsBlue-500 flex items-center justify-center text-white shrink-0 mt-0.5 border-2 border-white shadow-sm animate-pulse">
              <div className="w-2 h-2 rounded-full bg-white" />
            </div>
            <div className="flex flex-col w-full">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-pawsBlue-600">En ruta a tu dirección</span>
                <span className="text-[10px] font-bold text-slate-400">16:22</span>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-4 relative z-10 opacity-50">
            <div className="w-5 h-5 rounded-full bg-slate-200 border-2 border-white flex shrink-0 mt-0.5" />
            <div className="flex flex-col w-full">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-slate-500">Llegada, examen y atención</span>
                <span className="text-[10px] font-bold text-slate-400">16:34 (Est)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 pt-2">
          <Button3D variant="outline" fullWidth size="md">Reprogramar</Button3D>
          <Button3D variant="ghost" fullWidth size="md" className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100">
            Cancelar Visita
          </Button3D>
        </div>

      </Card3D>
    </div>
  );
}

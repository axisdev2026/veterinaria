'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Badge3D } from '@/components/ui/Badge3D';
import { Button3D } from '@/components/ui/Button3D';
import {
  Map,
  Navigation,
  MapPin,
  Car,
  User,
  Clock,
  Phone,
  MessageCircle,
  AlertCircle
} from 'lucide-react';

export default function AdminFleetTrackingPage() {
  const [progressUnit1, setProgressUnit1] = useState(30);

  useEffect(() => {
    // Simular el avance del mismo coche que ve el cliente
    const timer = setInterval(() => {
      setProgressUnit1((prev) => (prev < 80 ? prev + 5 : 80));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-[calc(100vh)] lg:h-screen bg-[#E2E8F0] overflow-hidden font-sans flex flex-col lg:flex-row">

      {/* 1. SIDEBAR (Active Routes / Dispatch) */}
      <div className="w-full lg:w-96 bg-white border-r border-slate-200 shadow-xl z-20 flex flex-col h-1/2 lg:h-full overflow-y-auto">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-white sticky top-0 z-10 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-pawsBlue-600">
            <Map className="w-6 h-6" />
            <h1 className="text-xl font-black text-slate-900 tracking-tight">Rastreo de Flotilla</h1>
          </div>
          <p className="text-xs font-bold text-slate-500">Monitor en vivo de unidades móviles y choferes.</p>
        </div>

        {/* Active Route Cards */}
        <div className="p-4 flex flex-col gap-4">

          {/* UNIDAD 1 (Concordancia con el cliente) */}
          <div className="bg-white border-2 border-pawsBlue-500 rounded-3xl p-4 shadow-btn-paws flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-pawsBlue-500/10 rounded-bl-full -z-10" />

            {/* Status Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <Badge3D variant="blue" className="animate-pulse">
                🚗 En Ruta al Domicilio
              </Badge3D>
              <span className="text-[10px] font-black text-slate-400 flex items-center gap-1">
                ETA: 15 MIN
              </span>
            </div>

            {/* Personnel Assigned */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src="https://randomuser.me/api/portraits/men/44.jpg" alt="Chofer" className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" />
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase text-slate-400">Unidad 1 (Chofer)</span>
                    <span className="text-xs font-black text-slate-900">Mario López</span>
                  </div>
                </div>
                <Badge3D variant="slate" className="text-[10px]">JX-1920</Badge3D>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" />
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase text-slate-400">Médico a bordo</span>
                    <span className="text-xs font-black text-slate-900">Dr. Roberto Silva</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Client Destination Info */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-2 mt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-700">Av. Insurgentes Sur #1204</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-500">Paciente: <strong className="text-slate-900">Max (Golden)</strong></span>
                <span className="text-[10px] font-bold text-slate-500">Servicio: Baño & Vacuna</span>
              </div>
            </div>

            {/* Quick Comm Buttons */}
            <div className="flex gap-2">
              <button className="flex-1 bg-white border-2 border-slate-200 text-slate-600 font-black text-xs py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50">
                <MessageCircle className="w-4 h-4" /> Base
              </button>
              <button className="flex-1 bg-emerald-50 border-2 border-emerald-100 text-emerald-600 font-black text-xs py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-100">
                <Phone className="w-4 h-4" /> Llamar Unidad
              </button>
            </div>
          </div>

          {/* UNIDAD 2 (Simulada, Libre) */}
          <div className="bg-white border-2 border-slate-100 rounded-3xl p-4 shadow-sm flex flex-col gap-4 opacity-75">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <Badge3D variant="slate">
                🅿️ En Base (Disponible)
              </Badge3D>
              <span className="text-[10px] font-black text-emerald-500">
                LISTA
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="https://randomuser.me/api/portraits/men/22.jpg" alt="Chofer" className="w-10 h-10 rounded-full object-cover border border-slate-200 shadow-sm" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-black uppercase text-slate-400">Unidad 2 (Chofer)</span>
                  <span className="text-xs font-black text-slate-900">Pedro Gtz</span>
                </div>
              </div>
              <Badge3D variant="slate" className="text-[10px]">MY-4422</Badge3D>
            </div>
          </div>

        </div>
      </div>

      {/* 2. MAIN MAP CANVAS (Google Maps Style Edge-to-Edge) */}
      <div className="relative flex-1 bg-[#e5e3df] z-0 h-1/2 lg:h-full">
        {/* Tiles / Background de Maps */}
        <div
          className="absolute inset-0 opacity-60 mix-blend-multiply"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200")', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />

        {/* Watermark Google */}
        <div className="absolute bottom-6 left-4 z-10 flex items-center gap-1 opacity-70">
          <span className="font-bold text-sm text-slate-800">Google</span>
        </div>

        {/* CLINICA (Base) */}
        <div className="absolute top-[35%] left-[18%] transform -translate-x-1/2 -translate-y-1/2 z-0 flex flex-col items-center">
           <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-white border-2 border-white shadow-lg font-bold text-2xl">
             🏥
           </div>
           <span className="mt-1 bg-white px-2 py-0.5 rounded shadow text-[10px] font-black text-slate-800">BASE</span>
        </div>

        {/* RUTA UNIDAD 1 */}
        <div className="absolute top-[35%] left-[20%] right-[20%] h-1.5 bg-slate-400 rounded-full" style={{ transform: 'rotate(15deg)' }}>
           <div
             className="h-full bg-rappi-500 rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(255,68,31,0.5)]"
             style={{ width: `${progressUnit1}%` }}
           />
        </div>

        {/* MARCADOR UNIDAD 1 (Moviéndose, exactamente en concordancia con app del cliente) */}
        <div
          className="absolute z-20 transition-all duration-700 ease-out"
          style={{ top: `calc(35% + ${progressUnit1 * 0.25}px)`, left: `calc(20% + ${progressUnit1}%)`, transform: 'translate(-50%, -50%)' }}
        >
          {/* Sombra */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/40 blur-sm rounded-full" />
          {/* Auto */}
          <div className="w-14 h-14 bg-pawsBlue-600 rounded-full flex items-center justify-center text-2xl border-[3px] border-white shadow-xl relative">
            🚗
            {/* Indicador de Chofer y Médico (Concordancia) */}
            <div className="absolute -top-2 -right-2 bg-amber-400 text-amber-900 text-[9px] font-black px-1.5 py-0.5 rounded-md border border-white">
              U-1
            </div>
          </div>
        </div>

        {/* DESTINO DEL CLIENTE (Max) */}
        <div className="absolute top-[45%] left-[80%] transform -translate-x-1/2 -translate-y-1/2 z-0 flex flex-col items-center">
           <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white border-2 border-white shadow-lg">
             <MapPin className="w-4 h-4" />
           </div>
           <span className="mt-1 bg-white px-2 py-0.5 rounded shadow text-[10px] font-black text-slate-800">Cita: Max</span>
        </div>

      </div>

    </div>
  );
}

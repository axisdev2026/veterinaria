'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, CheckCircle2, Phone, MessageCircle, MapPin, User, Car } from 'lucide-react';

export default function ClientUberTrackingPage() {
  const [progress, setProgress] = useState(30);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 80 ? prev + 5 : 80));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans">

      {/* 1. GOOGLE MAPS BACKGROUND (Container ready for @react-google-maps/api) */}
      <div className="absolute inset-0 z-0 bg-[#e5e3df]">
        {/* Placeholder visual realista para Google Maps (Tiles) */}
        <div
          className="absolute inset-0 opacity-60 mix-blend-multiply"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200")', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />

        {/* Watermark de Google Maps */}
        <div className="absolute bottom-64 left-4 z-10 flex items-center gap-1 opacity-70">
          <span className="font-bold text-sm text-slate-800">Google</span>
        </div>

        {/* Ruta GPS dibujada sobre el mapa */}
        <div className="absolute top-[35%] left-[20%] right-[20%] h-1.5 bg-slate-400 rounded-full" style={{ transform: 'rotate(15deg)' }}>
           <div
             className="h-full bg-rappi-500 rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(255,68,31,0.5)]"
             style={{ width: `${progress}%` }}
           />
        </div>

        {/* Marcador del Vehículo en Tiempo Real */}
        <div
          className="absolute z-10 transition-all duration-700 ease-out"
          style={{ top: `calc(35% + ${progress * 0.25}px)`, left: `calc(20% + ${progress}%)`, transform: 'translate(-50%, -50%)' }}
        >
          {/* Sombra */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/40 blur-sm rounded-full" />
          {/* Vehiculo / Chofer */}
          <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center text-xl border-[3px] border-white shadow-xl">
            🚗
          </div>
        </div>

        {/* Marcador de Destino (Domicilio del cliente) */}
        <div className="absolute top-[45%] left-[80%] transform -translate-x-1/2 -translate-y-1/2 z-0">
           <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white border-2 border-white shadow-lg">
             <MapPin className="w-4 h-4" />
           </div>
        </div>
      </div>

      {/* 2. TOP UI LAYER (Floating Buttons & Huge Typography) */}
      <div className="absolute top-0 left-0 right-0 z-20 p-5 flex flex-col gap-6">
        <div className="flex justify-between items-center pt-8">
          <Link href="/client/pets">
            <button className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-slate-100 text-slate-800 hover:scale-105 transition-transform">
              <X className="w-6 h-6" />
            </button>
          </Link>
          <button className="px-5 py-3 bg-white rounded-full shadow-lg border border-slate-100 font-bold text-sm text-slate-800 hover:scale-105 transition-transform">
            Ayuda
          </button>
        </div>

        <div className="flex flex-col gap-1 drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)]">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">¡En camino!</h1>
          <span className="text-slate-800 font-extrabold mt-1 text-sm">Llega en</span>
          <div className="flex items-baseline gap-2 text-slate-900">
            <span className="text-7xl font-black tracking-tighter leading-none -ml-1">15</span>
            <span className="text-2xl font-black">min</span>
          </div>
          <p className="text-slate-800 font-bold text-sm max-w-[250px] leading-snug mt-1 bg-white/60 p-2 rounded-xl backdrop-blur-sm inline-block w-fit border border-white/50">
            La unidad va en camino a tu domicilio. ¡Gracias por tu paciencia!
          </p>
        </div>
      </div>

      {/* 3. BOTTOM SHEET (White Panel) */}
      <div className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-[36px] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] pb-8 pt-6 px-6 flex flex-col gap-5 max-h-[50vh] overflow-y-auto">

        {/* Tracker Line */}
        <div className="relative flex justify-between items-start pt-2 px-2">
          {/* Track Line */}
          <div className="absolute top-5 left-10 right-10 h-1 bg-slate-100 -z-10" />

          {/* 1. Confirmado */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border-2 border-white">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-slate-900 leading-tight">Confirmado</span>
              <span className="text-[10px] font-bold text-slate-400">12:05</span>
            </div>
          </div>

          {/* 2. En Camino */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-rappi-500 text-white flex items-center justify-center shadow-lg -mt-1 border-2 border-white">
              <span className="text-xl">🚗</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-rappi-600 leading-tight">En camino</span>
              <span className="text-[10px] font-bold text-slate-400">12:15</span>
            </div>
          </div>

          {/* 3. Recogido / En Atención */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border-2 border-white text-slate-400">
              <span className="text-lg">🩺</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold text-slate-400 leading-tight">Recogido /<br/>En Atención</span>
            </div>
          </div>

          {/* 4. Finalizado */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border-2 border-white text-slate-400">
              <span className="text-lg">🏡</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold text-slate-400 leading-tight">Finalizado</span>
            </div>
          </div>
        </div>

        <div className="h-px bg-slate-100 w-full" />

        {/* Roles Details */}
        <div className="flex flex-col gap-4">

          {/* Médico Veterinario (Sin Placas) */}
          <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-3">
              <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-200" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1"><User className="w-3 h-3" /> Médico Veterinario</span>
                <h3 className="text-sm font-black text-slate-900">Dr. Roberto Silva</h3>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="w-9 h-9 rounded-full bg-white flex items-center justify-center text-slate-600 shadow-sm border border-slate-200 hover:bg-slate-50">
                <MessageCircle className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unidad de Transporte / Chofer (Con Placas) */}
          <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3">
              <img src="https://randomuser.me/api/portraits/men/44.jpg" alt="Driver" className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-200" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-rappi-500 uppercase flex items-center gap-1"><Car className="w-3 h-3" /> Unidad Asignada</span>
                <h3 className="text-sm font-black text-slate-900">Mario López (Chofer)</h3>
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mt-0.5">
                  <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">Placas: JX-1920</span>
                  <span>•</span>
                  <span className="text-slate-900">★ 4.9</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a href="tel:+5212345678" className="w-9 h-9 rounded-full bg-rappi-50 flex items-center justify-center text-rappi-600 border border-rappi-100 hover:bg-rappi-100">
                <Phone className="w-4 h-4" />
              </a>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

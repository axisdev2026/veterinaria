'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, CheckCircle2, Phone, MessageCircle } from 'lucide-react';

export default function ClientUberTrackingPage() {
  const [progress, setProgress] = useState(45);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 90 ? prev + 5 : 90));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans">

      {/* 1. MAP BACKGROUND (Simulated Full Screen Isomorphic Map) */}
      <div className="absolute inset-0 z-0">
        {/* Simulación de mapa isométrico claro */}
        <div className="absolute inset-0 bg-[radial-gradient(#CBD5E1_1px,transparent_1px)] [background-size:24px_24px] bg-[#E2E8F0] opacity-50" />

        {/* Ruta GPS dibujada */}
        <div className="absolute top-[30%] left-[20%] right-[20%] h-2 bg-slate-300 rounded-full" style={{ transform: 'rotate(25deg)' }}>
           <div
             className="h-full bg-slate-800 rounded-full transition-all duration-700 ease-out"
             style={{ width: `${progress}%` }}
           />
        </div>

        {/* Marcador del Vehículo (Scooter / Moto) */}
        <div
          className="absolute z-10 transition-all duration-700 ease-out"
          style={{ top: `calc(30% + ${progress * 0.4}px)`, left: `calc(20% + ${progress}%)`, transform: 'translate(-50%, -50%)' }}
        >
          {/* Sombra */}
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/20 blur-sm rounded-full" />
          {/* Vehiculo */}
          <div className="w-14 h-14 bg-slate-900 rounded-full flex items-center justify-center text-2xl border-4 border-white shadow-xl">
            🛵
          </div>
        </div>
      </div>

      {/* 2. TOP UI LAYER (Floating Buttons & Huge Typography) */}
      <div className="absolute top-0 left-0 right-0 z-20 p-5 flex flex-col gap-6">
        {/* Header Action Buttons */}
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

        {/* Uber Eats Style Typography */}
        <div className="flex flex-col gap-1 drop-shadow-md">
          <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">¡En camino!</h1>
          <span className="text-slate-600 font-bold mt-1 text-sm">Llega en</span>
          <div className="flex items-baseline gap-2">
            <span className="text-7xl font-black text-slate-900 tracking-tighter leading-none -ml-1">24</span>
            <span className="text-2xl font-black text-slate-900">min</span>
          </div>
          <p className="text-slate-600 font-bold text-sm max-w-[250px] leading-snug mt-1">
            Tu veterinario va en camino. ¡Gracias por tu paciencia!
          </p>
        </div>
      </div>

      {/* 3. BOTTOM SHEET (White Panel) */}
      <div className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-[36px] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] pb-8 pt-6 px-6 flex flex-col gap-6">

        {/* Status Tracker Line (Horizontal) */}
        <div className="relative flex justify-between items-start pt-2">

          {/* Background Track Line */}
          <div className="absolute top-5 left-8 right-8 h-1 bg-slate-100 -z-10" />

          {/* Step 1 */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-[#E03211] text-white flex items-center justify-center shadow-md">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-slate-900 leading-tight">Confirmado</span>
              <span className="text-[10px] font-bold text-slate-400">12:05</span>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-[#E03211] text-white flex items-center justify-center shadow-md">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-slate-900 leading-tight">Preparando</span>
              <span className="text-[10px] font-bold text-slate-400">12:12</span>
            </div>
          </div>

          {/* Step 3 (Current) */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-11 h-11 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-lg -mt-0.5 border-2 border-white">
              <span className="text-xl">🛵</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-slate-900 leading-tight">En camino</span>
              <span className="text-[10px] font-bold text-slate-400">12:20</span>
            </div>
          </div>

          {/* Step 4 (Pending) */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
              <span className="text-lg opacity-30">📦</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold text-slate-400 leading-tight">Entregado</span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-slate-100 w-full" />

        {/* Vet Card */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-14 h-14 rounded-full object-cover shadow-sm border border-slate-100" />
            <div className="flex flex-col">
              <h3 className="text-sm font-black text-slate-900">Dr. Roberto Silva</h3>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mt-0.5">
                <span>Placas: JX-1920</span>
                <span>•</span>
                <span className="flex items-center text-slate-900">★ 4.9</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
              <MessageCircle className="w-5 h-5" />
            </button>
            <a href="tel:+5212345678" className="w-10 h-10 rounded-full bg-[#E03211]/10 flex items-center justify-center text-[#E03211] hover:bg-[#E03211]/20 transition-colors">
              <Phone className="w-5 h-5" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Dog,
  Cat,
  Pill,
  Syringe,
  FileText,
  Plus,
  ShieldCheck,
  ChevronRight,
  Sparkles,
  Navigation,
  Clock,
  Zap,
  Calendar,
  Stethoscope,
  Heart,
  Search,
  SlidersHorizontal
} from 'lucide-react';

export default function ClientPetsPage() {
  const [activePetId, setActivePetId] = useState('1');

  const pets = [
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Golden Retriever',
      age: '3 años',
      weight: '28.5 kg',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      status: 'Sano & Al día',
      healthScore: 98,
      activePrescription: {
        medication: 'Amoxicilina 250mg',
        dosage: '1 pastilla cada 12 horas',
        nextDose: '08:00 PM (En 2 hrs)',
      },
      nextVaccine: '15 Mar 2026 (Rabia)',
      lastConsultation: '12 Ene 2026',
    },
    {
      id: '2',
      name: 'Michi',
      species: 'cat',
      breed: 'Persa Blanco',
      age: '2 años',
      weight: '4.2 kg',
      photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
      status: 'En tratamiento',
      healthScore: 85,
      activePrescription: {
        medication: 'Gotas Ketoconazol',
        dosage: '2 gotas en oído derecho',
        nextDose: 'Mañana 09:00 AM',
      },
      nextVaccine: '10 Abr 2026 (Triple)',
      lastConsultation: '20 Dic 2025',
    },
  ];

  const currentPet = pets.find(p => p.id === activePetId) || pets[0];

  return (
    <div className="flex flex-col gap-5 text-slate-900 font-sans">

      {/* 1. Rappi Live Delivery / Vet Tracking Floating Banner */}
      <Link href="/client/tracking/1">
        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="bg-gradient-to-r from-rappi-500 via-rappi-600 to-amber-500 text-white p-3.5 rounded-2xl shadow-rappi-md flex items-center justify-between cursor-pointer border border-rappi-400/40"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center font-bold text-white text-lg shrink-0">
              🚗
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping" />
                <span>Dr. Roberto en Ruta</span>
              </div>
              <h4 className="font-extrabold text-xs text-white">Visita a Domicilio • Llega en ~8 min</h4>
            </div>
          </div>
          <div className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full text-[11px] font-black flex items-center gap-1 text-white shrink-0">
            <span>Ver Mapa</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </div>
        </motion.div>
      </Link>

      {/* 2. Pet Profile Stories Bar (Instagram/Rappi Style Stories) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-slate-400">Mis Mascotas</span>
          <span className="text-[11px] font-bold text-rappi-500">+ Agregar nueva</span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
          {pets.map((p) => {
            const isSelected = p.id === activePetId;
            return (
              <button
                key={p.id}
                onClick={() => setActivePetId(p.id)}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full border transition-all shrink-0 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md scale-105'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <img
                  src={p.photoUrl}
                  alt={p.name}
                  className="w-7 h-7 rounded-full object-cover border border-white"
                />
                <span className="text-xs font-extrabold">{p.name}</span>
                <span className="text-[10px] opacity-75">{p.species === 'dog' ? '🐶' : '🐱'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Quick Service Categories 4-Grid (Rappi Category Buttons) */}
      <div className="grid grid-cols-4 gap-2">
        <Link href="/client/request-service" className="flex flex-col items-center gap-1.5 group">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rappi-50 to-rappi-100 border border-rappi-200 text-rappi-500 flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
            🚗
          </div>
          <span className="text-[10px] font-extrabold text-slate-700 text-center leading-tight">Domicilio</span>
        </Link>

        <Link href="/client/request-service" className="flex flex-col items-center gap-1.5 group">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 text-emerald-600 flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
            🩺
          </div>
          <span className="text-[10px] font-extrabold text-slate-700 text-center leading-tight">Consulta</span>
        </Link>

        <Link href="/client/request-service" className="flex flex-col items-center gap-1.5 group">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100 border border-sky-200 text-sky-600 flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
            🧼
          </div>
          <span className="text-[10px] font-extrabold text-slate-700 text-center leading-tight">Baño & Corte</span>
        </Link>

        <Link href="/client/shop" className="flex flex-col items-center gap-1.5 group">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center text-xl shadow-xs group-hover:scale-105 transition-transform">
            💊
          </div>
          <span className="text-[10px] font-extrabold text-slate-700 text-center leading-tight">Farmacia</span>
        </Link>
      </div>

      {/* 4. Active Pet Health Summary Card (Clean Apple/Rappi Pay Style) */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-clean-card flex flex-col gap-4">
        {/* Card Top: Pet Avatar & Health Status */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <img
                src={currentPet.photoUrl}
                alt={currentPet.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-slate-100 shadow-sm"
              />
              <span className="absolute -bottom-1 -right-1 bg-white rounded-full px-1 text-[10px] shadow-xs border">
                {currentPet.species === 'dog' ? '🐶' : '🐱'}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-xl text-slate-900">{currentPet.name}</h3>
                <span className="text-xs font-bold text-slate-400">({currentPet.breed})</span>
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {currentPet.age} • {currentPet.weight}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-black text-xs flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>{currentPet.status}</span>
            </div>
            <span className="text-[10px] text-slate-400 font-bold mt-1">Salud: {currentPet.healthScore}%</span>
          </div>
        </div>

        {/* Prescription Alert pill */}
        {currentPet.activePrescription && (
          <div className="bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-2xl flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-black text-amber-900">
              <span className="flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-amber-600" /> Dosis Pendiente:
              </span>
              <span className="text-[10px] bg-white text-amber-900 px-2 py-0.5 rounded-full font-extrabold border border-amber-200">
                {currentPet.activePrescription.nextDose}
              </span>
            </div>
            <p className="font-extrabold text-xs text-slate-900 mt-1">{currentPet.activePrescription.medication}</p>
            <p className="text-[11px] text-slate-600 font-medium">{currentPet.activePrescription.dosage}</p>
          </div>
        )}

        {/* Vaccines & Consultations Horizontal Chips */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <Syringe className="w-4 h-4 text-rappi-500 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Próx. Vacuna</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.nextVaccine}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Última Visita</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.lastConsultation}</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <Link href="/client/request-service">
          <button className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-rappi-500 to-rappi-600 text-white font-black text-xs shadow-rappi-sm border-b-2 border-rappi-700 active:translate-y-0.5 flex items-center justify-center gap-2 transition-all">
            <span>Pedir Servicio a Domicilio para {currentPet.name}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </Link>
      </div>

      {/* 5. Rappi Promo Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-3xl flex items-center justify-between border border-slate-700 shadow-md">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-black uppercase text-rappi-400 tracking-wider">Promoción de la Semana</span>
          <h4 className="font-black text-sm text-white">20% OFF en Baño a Domicilio</h4>
          <p className="text-[11px] text-slate-300 font-medium">Aplica para perros y gatos este fin de semana.</p>
        </div>
        <Link href="/client/request-service">
          <button className="px-3.5 py-2 rounded-xl bg-rappi-500 text-white font-extrabold text-xs shadow-rappi-sm shrink-0">
            Pedir
          </button>
        </Link>
      </div>
    </div>
  );
}

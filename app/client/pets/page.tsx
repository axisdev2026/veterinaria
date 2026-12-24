'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Icon3D } from '@/components/ui/Icon3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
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
  Heart
} from 'lucide-react';

export default function ClientPetsPage() {
  const [activePetId, setActivePetId] = useState('1');

  const pets = [
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Labrador Retriever',
      age: '5 meses',
      weight: '12 kg',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=800',
      status: 'Saludable',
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
      photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=800',
      status: 'En tratamiento',
      healthScore: 88,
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

      {/* 1. Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Heart className="w-6 h-6 text-pawsBlue-500 fill-pawsBlue-500" /> Mis Mascotas
          </h1>
          <p className="text-slate-500 text-xs font-semibold mt-0.5">
            Expediente médico, carnet y solicitud a domicilio.
          </p>
        </div>

        <Badge3D variant="blue" icon={<Sparkles className="w-3.5 h-3.5" />}>
          VetCare Paws
        </Badge3D>
      </div>

      {/* 2. Filter Pills Category Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {pets.map((p) => {
          const isSelected = p.id === activePetId;
          return (
            <button
              key={p.id}
              onClick={() => setActivePetId(p.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-black text-xs transition-all shrink-0 ${
                isSelected
                  ? 'bg-pawsBlue-500 text-white shadow-paws-blue scale-105'
                  : 'bg-white text-slate-600 border border-pawsBlue-100 hover:bg-pawsBlue-50'
              }`}
            >
              <span>{p.species === 'dog' ? '🐶' : '🐱'}</span>
              <span>{p.name}</span>
            </button>
          );
        })}
        <button className="flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-pawsBlue-100 text-pawsBlue-600 font-bold text-xs shrink-0 hover:bg-pawsBlue-50">
          <Plus className="w-3.5 h-3.5" /> Agregar
        </button>
      </div>

      {/* 3. BORDERLESS PET HERO CARD (Envato Paws Style - NO BORDER ON IMAGE) */}
      <div className="bg-white rounded-[32px] p-5 border border-pawsBlue-100/80 shadow-paws-card flex flex-col gap-4 relative overflow-hidden">

        {/* Full-bleed BORDERLESS Pet Image */}
        <div className="relative w-full h-56 rounded-2xl overflow-hidden shadow-md">
          <img
            src={currentPet.photoUrl}
            alt={currentPet.name}
            className="w-full h-full object-cover border-0 outline-none transform hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent pointer-events-none" />

          {/* Species Overlay */}
          <div className="absolute top-3 left-3">
            <Badge3D variant="white" icon={<Sparkles className="w-3 h-3 text-pawsBlue-500" />}>
              {currentPet.species === 'dog' ? '🐶 Perro' : '🐱 Gato'}
            </Badge3D>
          </div>

          {/* Health Status Overlay */}
          <div className="absolute top-3 right-3">
            <div className="px-3 py-1 rounded-full bg-emerald-500 text-white font-black text-xs shadow-md flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{currentPet.status}</span>
            </div>
          </div>

          {/* Pet Info Overlay */}
          <div className="absolute bottom-3 left-4 text-white">
            <h3 className="text-2xl font-black text-white leading-tight drop-shadow-md">{currentPet.name}</h3>
            <p className="text-xs font-bold text-slate-200 opacity-90">{currentPet.breed} • {currentPet.age} • {currentPet.weight}</p>
          </div>
        </div>

        {/* Prescription Card */}
        {currentPet.activePrescription && (
          <div className="bg-pawsBlue-50/80 border border-pawsBlue-100 p-3.5 rounded-2xl flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-black text-pawsBlue-800">
              <span className="flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-pawsBlue-500" /> Dosis Pendiente:
              </span>
              <span className="text-[10px] bg-white text-pawsBlue-700 px-2.5 py-0.5 rounded-full font-black border border-pawsBlue-200">
                {currentPet.activePrescription.nextDose}
              </span>
            </div>
            <p className="font-extrabold text-xs text-slate-900 mt-1">{currentPet.activePrescription.medication}</p>
            <p className="text-[11px] text-slate-600 font-medium">{currentPet.activePrescription.dosage}</p>
          </div>
        )}

        {/* Vaccines & Consultations */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <Syringe className="w-4 h-4 text-pawsBlue-500 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Próx. Vacuna</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.nextVaccine}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-pawsBlue-600 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Última Consulta</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.lastConsultation}</span>
            </div>
          </div>
        </div>

        <Link href="/client/request-service">
          <Button3D variant="blue" fullWidth size="lg" icon={<ChevronRight className="w-5 h-5" />}>
            Solicitar Servicio para {currentPet.name}
          </Button3D>
        </Link>
      </div>

      {/* 4. BOXEE-STYLE SERVICES MENU SECTION (Horizontal Cards with 3D Illustration & Chevron Arrow) */}
      <div className="flex flex-col gap-3 pt-2">
        <h2 className="text-base font-black text-slate-900 tracking-tight">Servicios Veterinarios (Estilo Boxee)</h2>

        {/* Option 1: Visita a Domicilio (Scooter/Auto) */}
        <Link href="/client/request-service">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="domicilio" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Visita a Domicilio Express
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  El veterinario acude a tu casa en vehículo equipado con GPS.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

        {/* Option 2: Consulta en Clínica */}
        <Link href="/client/request-service">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="consulta" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Consulta Médica en Clínica
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Atención médica presencial en consultorio especializado.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

        {/* Option 3: Baño & Estética */}
        <Link href="/client/request-service">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="bano" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Baño & Estética Canina/Felina
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Secado, corte de uñas, limpieza de oídos y aroma.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

        {/* Option 4: Farmacia & Marketplace */}
        <Link href="/client/shop">
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="farmacia" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Farmacia & Tienda Veterinaria
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Alimentos de alta gama, desparasitantes y recetas a domicilio.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>
      </div>
    </div>
  );
}

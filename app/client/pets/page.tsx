'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Dog,
  Cat,
  Pill,
  Syringe,
  Calendar,
  FileText,
  Clock,
  Plus,
  ShieldCheck,
  ChevronRight,
  Heart
} from 'lucide-react';

export default function ClientPetsPage() {
  const myPets = [
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Golden Retriever',
      age: '3 años',
      weight: '28.5 kg',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      status: 'Sano & Al día',
      activePrescription: {
        medication: 'Amoxicilina 250mg',
        dosage: '1 pastilla cada 12 horas',
        nextDose: '08:00 PM (En 2 hrs)',
      },
      nextVaccine: '15 Marzo 2026 (Rabia)',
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
      activePrescription: {
        medication: 'Gotas ketoconazol',
        dosage: '2 gotas en oído derecho',
        nextDose: 'Mañana 09:00 AM',
      },
      nextVaccine: '10 Abril 2026 (Triple Felina)',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Heart className="w-7 h-7 text-rose-500 fill-rose-500" /> Mis Mascotas
          </h1>
          <p className="text-slate-400 text-xs md:text-sm font-medium mt-1">
            Carnet médico digital, recetas activas y horarios de medicamentos.
          </p>
        </div>

        <Link href="/client/request-service">
          <Button3D variant="blue" size="sm" icon={<Plus className="w-4 h-4" />}>
            Pedir Servicio
          </Button3D>
        </Link>
      </div>

      {/* Pet Cards List */}
      <div className="flex flex-col gap-5">
        {myPets.map((pet) => (
          <Card3D key={pet.id} depth="lg" glass={false} className="bg-slate-800/90 border-slate-700 p-6 flex flex-col gap-5">
            {/* Top Info */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={pet.photoUrl}
                  alt={pet.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-sky-400 shadow-3d-blue shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-black text-white">{pet.name}</h2>
                    <Badge3D variant={pet.species === 'dog' ? 'emerald' : 'blue'}>
                      {pet.species === 'dog' ? '🐶 Perro' : '🐱 Gato'}
                    </Badge3D>
                  </div>
                  <p className="text-xs text-slate-300 font-semibold mt-1">
                    {pet.breed} • {pet.age} • {pet.weight}
                  </p>
                </div>
              </div>

              <Badge3D variant="emerald" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                {pet.status}
              </Badge3D>
            </div>

            {/* Active Medication Alert Card */}
            {pet.activePrescription && (
              <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                  <span className="flex items-center gap-1.5">
                    <Pill className="w-4 h-4 text-amber-400 animate-bounce" /> Medicamento Activo:
                  </span>
                  <span className="text-[11px] bg-amber-500/20 px-2 py-0.5 rounded-lg border border-amber-500/40">
                    Próxima dosis: {pet.activePrescription.nextDose}
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-white">{pet.activePrescription.medication}</h4>
                <p className="text-xs text-slate-300 font-medium">{pet.activePrescription.dosage}</p>
              </div>
            )}

            {/* Vaccine & Consultation Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-300 border-t border-slate-700/80">
              <div className="flex items-center gap-2 bg-slate-900/60 p-3 rounded-xl border border-slate-700">
                <Syringe className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">Próxima Vacuna</span>
                  <span className="font-bold text-white">{pet.nextVaccine}</span>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-xl border border-slate-700">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold">Historial Clínico</span>
                    <span className="font-bold text-white">4 Consultas previas</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <Link href="/client/request-service" className="flex-1">
                <Button3D variant="blue" fullWidth size="md">
                  Solicitar Cita / Baño para {pet.name}
                </Button3D>
              </Link>
            </div>
          </Card3D>
        ))}
      </div>
    </div>
  );
}

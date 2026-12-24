'use client';

import React from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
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
  Heart,
  CalendarPlus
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
      {/* Header Banner */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Heart className="w-7 h-7 text-rappi-500 fill-rappi-500" /> Mis Mascotas
          </h1>
          <p className="text-slate-500 text-xs md:text-sm font-medium mt-1">
            Carnet médico digital, dosis de medicamentos y vacunación.
          </p>
        </div>

        <Link href="/client/request-service">
          <Button3D variant="rappi" size="sm" icon={<CalendarPlus className="w-4 h-4" />}>
            Pedir Servicio
          </Button3D>
        </Link>
      </div>

      {/* Pet Cards */}
      <div className="flex flex-col gap-5">
        {myPets.map((pet) => (
          <Card3D key={pet.id} className="bg-white border border-slate-100 p-6 flex flex-col gap-5 rounded-[28px] shadow-clean-card">
            {/* Pet Identity Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={pet.photoUrl}
                  alt={pet.name}
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-rappi-500 shadow-rappi-sm shrink-0"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-black text-slate-900">{pet.name}</h2>
                    <Badge3D variant={pet.species === 'dog' ? 'green' : 'blue'}>
                      {pet.species === 'dog' ? '🐶 Perro' : '🐱 Gato'}
                    </Badge3D>
                  </div>
                  <p className="text-xs text-slate-500 font-extrabold mt-1">
                    {pet.breed} • {pet.age} • {pet.weight}
                  </p>
                </div>
              </div>

              <Badge3D variant="green" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                {pet.status}
              </Badge3D>
            </div>

            {/* Active Medication Reminders */}
            {pet.activePrescription && (
              <div className="bg-amber-50 border border-amber-200/80 p-4 rounded-2xl flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-black text-amber-800">
                  <span className="flex items-center gap-1.5">
                    <Pill className="w-4 h-4 text-amber-600" /> Medicamento Activo:
                  </span>
                  <span className="bg-white px-2.5 py-0.5 rounded-full border border-amber-200 text-[11px]">
                    {pet.activePrescription.nextDose}
                  </span>
                </div>
                <h4 className="font-extrabold text-sm text-slate-900">{pet.activePrescription.medication}</h4>
                <p className="text-xs text-slate-600 font-medium">{pet.activePrescription.dosage}</p>
              </div>
            )}

            {/* Vaccine & Medical History summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs text-slate-700">
              <div className="flex items-center gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <Syringe className="w-4 h-4 text-rappi-500 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold uppercase">Próxima Vacuna</span>
                  <span className="font-extrabold text-slate-900">{pet.nextVaccine}</span>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-vetGreen-600 shrink-0" />
                  <div>
                    <span className="text-[10px] text-slate-400 block font-bold uppercase">Historial Médico</span>
                    <span className="font-extrabold text-slate-900">4 Consultas previas</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-1">
              <Link href="/client/request-service" className="flex-1">
                <Button3D variant="rappi" fullWidth size="md" icon={<CalendarPlus className="w-4 h-4" />}>
                  Solicitar Servicio a Domicilio para {pet.name}
                </Button3D>
              </Link>
            </div>
          </Card3D>
        ))}
      </div>
    </div>
  );
}

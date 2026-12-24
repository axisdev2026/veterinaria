'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  Dog,
  Search,
  Plus,
  FileText,
  Pill,
  User,
  Phone,
  Weight,
  Syringe,
  X
} from 'lucide-react';

function AdminPetsContent() {
  const searchParams = useSearchParams();
  const initialPetId = searchParams.get('petId');

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPet, setSelectedPet] = useState<any | null>(null);

  const samplePets = [
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Golden Retriever',
      age: '3 años',
      weight: '28.5 kg',
      ownerName: 'Carlos Mendoza',
      phone: '+52 55 1234 5678',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      allergies: ['Penicilina'],
      lastConsultation: '12 Enero 2026',
      prescriptions: [
        { name: 'Amoxicilina + Ac. Clavulánico', dosage: '1 tab / 12 hrs', duration: '7 días', status: 'Activa' }
      ],
      medicalHistory: [
        { date: '12 Ene 2026', vet: 'Dr. Roberto Silva', reason: 'Infección leve en oído derecho', diagnosis: 'Otitis externa leve' }
      ]
    },
    {
      id: '2',
      name: 'Michi',
      species: 'cat',
      breed: 'Persa Blanco',
      age: '2 años',
      weight: '4.2 kg',
      ownerName: 'Laura Gómez',
      phone: '+52 55 9876 5432',
      photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
      allergies: ['Ninguna conocida'],
      lastConsultation: '20 Diciembre 2025',
      prescriptions: [],
      medicalHistory: [
        { date: '20 Dic 2025', vet: 'Dra. Elena Ramos', reason: 'Limpieza dental y Profilaxis', diagnosis: 'Sana post-profilaxis' }
      ]
    }
  ];

  // Auto-open modal if ?petId= is present in URL
  useEffect(() => {
    if (initialPetId) {
      const pet = samplePets.find(p => p.id === initialPetId);
      if (pet) setSelectedPet(pet);
    }
  }, [initialPetId]);

  const filteredPets = samplePets.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.ownerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Dog className="w-8 h-8 text-pawsBlue-600" /> Expedientes Clínicos
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Consulta rápida de historial, recetas y datos del dueño.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />}>
          Nuevo Expediente
        </Button3D>
      </div>

      <Card3D className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100">
        <Input3D
          icon={<Search className="w-5 h-5" />}
          placeholder="Buscar por nombre de mascota o dueño..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Card3D>

      {/* Pets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPets.map((pet) => (
          <Card3D key={pet.id} className="bg-white border border-slate-100 flex flex-col justify-between gap-5 p-5 rounded-[28px] shadow-clean-card">
            <div className="flex items-start gap-4">
              <img src={pet.photoUrl} alt={pet.name} className="w-20 h-20 rounded-2xl object-cover border-2 border-slate-100 shadow-sm shrink-0" />

              <div className="flex flex-col min-w-0">
                <h3 className="text-xl font-black text-slate-900 truncate">{pet.name}</h3>
                <span className="text-xs font-bold text-slate-500 truncate">{pet.breed}</span>
                <div className="flex items-center gap-3 text-xs text-slate-600 font-semibold mt-1">
                  <span>{pet.age}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1"><Weight className="w-3 h-3" /> {pet.weight}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs flex flex-col gap-1.5 font-bold">
              <div className="flex items-center justify-between text-slate-700">
                <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> Dueño:</span>
                <span className="text-slate-900">{pet.ownerName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> Tel:</span>
                <span className="text-pawsBlue-600">{pet.phone}</span>
              </div>
            </div>

            <Button3D variant="outline" fullWidth size="sm" icon={<FileText className="w-4 h-4" />} onClick={() => setSelectedPet(pet)}>
              Ver Historial Completo
            </Button3D>
          </Card3D>
        ))}
      </div>

      {/* Modal / Drawer Expediente */}
      {selectedPet && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card3D className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 rounded-[32px] shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <img src={selectedPet.photoUrl} alt={selectedPet.name} className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-200 shadow-sm" />
                <div>
                  <h2 className="text-2xl font-black text-slate-900">{selectedPet.name}</h2>
                  <p className="text-xs text-slate-500 font-bold">{selectedPet.breed} • {selectedPet.age}</p>
                </div>
              </div>
              <button onClick={() => setSelectedPet(null)} className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Medical Content inside Modal... */}
            <div className="flex flex-col gap-4">
              <h3 className="font-black text-lg text-slate-900 flex items-center gap-2"><FileText className="w-5 h-5 text-pawsBlue-600" /> Historial de Consultas</h3>
              {selectedPet.medicalHistory.map((h: any, idx: number) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                    <span>{h.date}</span>
                    <span>{h.vet}</span>
                  </div>
                  <p className="text-sm font-black text-slate-900">Motivo: {h.reason}</p>
                  <p className="text-xs font-medium text-slate-700 mt-1">Diagnóstico: {h.diagnosis}</p>
                </div>
              ))}
            </div>

          </Card3D>
        </div>
      )}
    </div>
  );
}

export default function AdminPetsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-slate-500 font-bold">Cargando expediente...</div>}>
      <AdminPetsContent />
    </Suspense>
  );
}

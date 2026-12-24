'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  Dog,
  Cat,
  Search,
  Plus,
  FileText,
  Pill,
  Calendar,
  User,
  Phone,
  Weight,
  Syringe,
  X,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

export default function AdminPetsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPet, setSelectedPet] = useState<any | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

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
      consultationsCount: 8,
      prescriptions: [
        { name: 'Amoxicilina + Ac. Clavulánico', dosage: '1 tab / 12 hrs', duration: '7 días', status: 'Activa' },
        { name: 'Shampoo Ketoconazol', dosage: '2 baños / semana', duration: '1 mes', status: 'Completada' },
      ],
      medicalHistory: [
        { date: '12 Ene 2026', vet: 'Dr. Roberto Silva', reason: 'Infección leve en oído derecho', diagnosis: 'Otitis externa leve' },
        { date: '04 Nov 2025', vet: 'Dr. Roberto Silva', reason: 'Desparasitación y Vacunación Quíntuple', diagnosis: 'Paciente sano' },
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
      consultationsCount: 5,
      prescriptions: [
        { name: 'Meloxicam gotas 0.5mg', dosage: '3 gotas / 24 hrs', duration: '3 días', status: 'Completada' },
      ],
      medicalHistory: [
        { date: '20 Dic 2025', vet: 'Dra. Elena Ramos', reason: 'Limpieza dental y Profilaxis', diagnosis: 'Sana post-profilaxis' },
      ]
    },
    {
      id: '3',
      name: 'Rocky',
      species: 'dog',
      breed: 'Bulldog Francés',
      age: '1.5 años',
      weight: '11.8 kg',
      ownerName: 'Andrea Ruiz',
      phone: '+52 55 5555 4444',
      photoUrl: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&q=80&w=400',
      allergies: ['Alimento con pollo'],
      lastConsultation: '05 Enero 2026',
      consultationsCount: 3,
      prescriptions: [
        { name: 'Apoquel 5.4mg', dosage: '1/2 tab / 24 hrs', duration: 'Continua', status: 'Activa' },
      ],
      medicalHistory: [
        { date: '05 Ene 2026', vet: 'Dr. Roberto Silva', reason: 'Alergia atópica cutánea', diagnosis: 'Dermatitis alérgica' },
      ]
    },
  ];

  const filteredPets = samplePets.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.ownerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.breed.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Dog className="w-8 h-8 text-brand-600" /> Expedientes de Mascotas
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Consulta rápida de historial clínico, diagnósticos, recetas y fotos de cada perro y gato.
          </p>
        </div>

        <Button3D variant="brand" icon={<Plus className="w-4 h-4" />} onClick={() => setShowAddModal(true)}>
          Nuevo Expediente
        </Button3D>
      </div>

      {/* Search Bar */}
      <Card3D depth="sm" glass={false} className="bg-white p-4">
        <Input3D
          icon={<Search className="w-5 h-5" />}
          placeholder="Buscar por nombre de mascota, raza o dueño..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Card3D>

      {/* Pets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPets.map((pet) => (
          <Card3D key={pet.id} depth="md" className="flex flex-col justify-between gap-5 p-5">
            <div className="flex items-start gap-4">
              {/* Pet Photo 3D Frame */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-white shadow-3d-md shrink-0">
                <img src={pet.photoUrl} alt={pet.name} className="w-full h-full object-cover" />
                <div className="absolute top-1 right-1">
                  <Badge3D variant={pet.species === 'dog' ? 'emerald' : 'blue'} className="px-1.5 py-0.5 text-[10px]">
                    {pet.species === 'dog' ? '🐶 Perro' : '🐱 Gato'}
                  </Badge3D>
                </div>
              </div>

              <div className="flex flex-col min-w-0">
                <h3 className="text-xl font-black text-slate-900 truncate">{pet.name}</h3>
                <span className="text-xs font-bold text-slate-500 truncate">{pet.breed}</span>
                <div className="flex items-center gap-3 text-xs text-slate-600 font-semibold mt-1">
                  <span>{pet.age}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Weight className="w-3 h-3 text-slate-400" /> {pet.weight}
                  </span>
                </div>
              </div>
            </div>

            {/* Owner Info & Details */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-xs flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Dueño:
                </span>
                <span className="font-extrabold text-slate-900">{pet.ownerName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="font-bold flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> Teléfono:
                </span>
                <span className="font-semibold text-brand-600">{pet.phone}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-slate-200/60">
                <span className="font-bold">Última Consulta:</span>
                <span className="font-semibold">{pet.lastConsultation}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <Button3D
                variant="brand"
                fullWidth
                size="sm"
                icon={<FileText className="w-4 h-4" />}
                onClick={() => setSelectedPet(pet)}
              >
                Ver Expediente Completo
              </Button3D>
            </div>
          </Card3D>
        ))}
      </div>

      {/* Pet Expediente Drawer / Modal */}
      {selectedPet && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card3D depth="lg" glass={false} className="bg-white max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b pb-4">
              <div className="flex items-center gap-4">
                <img src={selectedPet.photoUrl} alt={selectedPet.name} className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-500 shadow-3d-sm" />
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-2xl font-black text-slate-900">{selectedPet.name}</h2>
                    <Badge3D variant={selectedPet.species === 'dog' ? 'emerald' : 'blue'}>
                      {selectedPet.species === 'dog' ? 'Perro' : 'Gato'}
                    </Badge3D>
                  </div>
                  <p className="text-xs text-slate-500 font-semibold">{selectedPet.breed} • {selectedPet.age} • {selectedPet.weight}</p>
                </div>
              </div>
              <button onClick={() => setSelectedPet(null)} className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Owner & Allergy Alert */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-400 uppercase">Datos del Dueño</span>
                <p className="font-extrabold text-slate-900 mt-1">{selectedPet.ownerName}</p>
                <p className="text-xs text-slate-600 mt-0.5">{selectedPet.phone}</p>
              </div>

              <div className="bg-rose-50 p-4 rounded-2xl border border-rose-200">
                <span className="text-xs font-bold text-rose-500 uppercase flex items-center gap-1">
                  <Syringe className="w-3.5 h-3.5" /> Alergias Conocidas
                </span>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {selectedPet.allergies.map((alg: string, idx: number) => (
                    <Badge3D key={idx} variant="rose">{alg}</Badge3D>
                  ))}
                </div>
              </div>
            </div>

            {/* Prescriptions Active */}
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Pill className="w-5 h-5 text-amber-500" /> Medicamentos Recetados
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {selectedPet.prescriptions.map((rx: any, idx: number) => (
                  <div key={idx} className="bg-amber-50/80 p-3.5 rounded-2xl border border-amber-200 flex items-center justify-between">
                    <div>
                      <h4 className="font-extrabold text-sm text-amber-950">{rx.name}</h4>
                      <p className="text-xs font-medium text-amber-900 mt-0.5">{rx.dosage} • Duración: {rx.duration}</p>
                    </div>
                    <Badge3D variant={rx.status === 'Activa' ? 'amber' : 'emerald'}>{rx.status}</Badge3D>
                  </div>
                ))}
              </div>
            </div>

            {/* Medical Consultations History */}
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand-600" /> Historial de Consultas Médicas
              </h3>
              <div className="flex flex-col gap-3">
                {selectedPet.medicalHistory.map((h: any, idx: number) => (
                  <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>{h.date} — {h.vet}</span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900">Motivo: {h.reason}</p>
                    <p className="text-xs text-slate-700 font-medium">Diagnóstico: {h.diagnosis}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button3D variant="glass" onClick={() => setSelectedPet(null)}>Cerrar</Button3D>
              <Button3D variant="brand" icon={<Plus className="w-4 h-4" />}>Agregar Nueva Consulta</Button3D>
            </div>
          </Card3D>
        </div>
      )}
    </div>
  );
}

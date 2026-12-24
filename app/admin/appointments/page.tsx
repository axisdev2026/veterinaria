'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  Dog,
  Cat,
  Navigation,
  CheckCircle2,
  AlertCircle,
  Plus,
  Filter
} from 'lucide-react';

export default function AdminAppointmentsPage() {
  const [filterType, setFilterType] = useState<'all' | 'clinic' | 'home'>('all');

  const appointmentsList = [
    {
      id: '1',
      petName: 'Max',
      species: 'Perro (Golden Retriever)',
      owner: 'Carlos Mendoza',
      phone: '+52 55 1234 5678',
      service: 'Baño de Estética + Vacuna Quíntuple',
      type: 'home_visit',
      address: 'Av. Insurgentes Sur #1204, Col. Del Valle',
      time: '10:30 AM',
      date: 'Hoy (15 Feb 2026)',
      status: 'in_transit',
      cost: '$650.00',
    },
    {
      id: '2',
      petName: 'Michi',
      species: 'Gato (Persa)',
      owner: 'Laura Gómez',
      phone: '+52 55 9876 5432',
      service: 'Consulta de Especialidad Ocular',
      type: 'clinic',
      address: 'En Consultorio Principal',
      time: '11:15 AM',
      date: 'Hoy (15 Feb 2026)',
      status: 'confirmed',
      cost: '$450.00',
    },
    {
      id: '3',
      petName: 'Rocky',
      species: 'Perro (Bulldog Francés)',
      owner: 'Andrea Ruiz',
      phone: '+52 55 5555 4444',
      service: 'Revisión Médica & Dermatología',
      type: 'home_visit',
      address: 'Calle Roma #45, Col. Condesa',
      time: '01:00 PM',
      date: 'Hoy (15 Feb 2026)',
      status: 'pending',
      cost: '$800.00',
    },
    {
      id: '4',
      petName: 'Luna',
      species: 'Gata (Siamesa)',
      owner: 'Fernando Torres',
      phone: '+52 55 2222 3333',
      service: 'Desparasitación Interna & Corte de Uñas',
      type: 'clinic',
      address: 'En Consultorio Principal',
      time: '02:30 PM',
      date: 'Hoy (15 Feb 2026)',
      status: 'completed',
      cost: '$320.00',
    },
  ];

  const filtered = appointmentsList.filter(app => {
    if (filterType === 'clinic') return app.type === 'clinic';
    if (filterType === 'home') return app.type === 'home_visit';
    return true;
  });

  return (
    <div className="flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-8 h-8 text-brand-600" /> Agenda de Citas & Domicilios
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Programación diaria de consultas en clínica y visitas con rastreo en vivo.
          </p>
        </div>

        <Button3D variant="brand" icon={<Plus className="w-4 h-4" />}>
          Agendar Nueva Cita
        </Button3D>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-2xl shadow-3d-sm w-fit border">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-xl font-extrabold text-xs transition-all ${
            filterType === 'all' ? 'bg-slate-900 text-white shadow-3d-sm' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Todas (4)
        </button>
        <button
          onClick={() => setFilterType('clinic')}
          className={`px-4 py-2 rounded-xl font-extrabold text-xs transition-all ${
            filterType === 'clinic' ? 'bg-brand-500 text-white shadow-3d-brand' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🏥 En Consultorio (2)
        </button>
        <button
          onClick={() => setFilterType('home')}
          className={`px-4 py-2 rounded-xl font-extrabold text-xs transition-all ${
            filterType === 'home' ? 'bg-sky-500 text-white shadow-3d-blue' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🚗 Visitas a Domicilio (2)
        </button>
      </div>

      {/* Appointments List */}
      <div className="flex flex-col gap-4">
        {filtered.map((app) => (
          <Card3D key={app.id} depth="md" className="flex flex-col md:flex-row md:items-center justify-between gap-5 p-5">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center text-xl font-bold shrink-0 shadow-3d-md">
                {app.species.includes('Perro') ? <Dog className="w-7 h-7 text-brand-400" /> : <Cat className="w-7 h-7 text-sky-400" />}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-slate-900">{app.petName}</h3>
                  <Badge3D variant={app.type === 'home_visit' ? 'blue' : 'emerald'}>
                    {app.type === 'home_visit' ? 'Visita a Domicilio' : 'Consultorio'}
                  </Badge3D>
                </div>

                <p className="text-sm font-extrabold text-brand-700 mt-1">{app.service}</p>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">Dueño: {app.owner} ({app.phone})</p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium mt-2">
                  <span className="flex items-center gap-1 font-bold">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> {app.time} — {app.date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {app.address}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between md:flex-col md:items-end gap-3 pt-3 md:pt-0 border-t md:border-0 border-slate-100">
              <div className="text-right">
                <span className="text-xs text-slate-400 font-bold uppercase block">Costo Estimado</span>
                <span className="text-xl font-black text-slate-900">{app.cost}</span>
              </div>

              <div className="flex items-center gap-2">
                {app.type === 'home_visit' && (
                  <Link href="/admin/tracking">
                    <Button3D variant="blue" size="sm" icon={<Navigation className="w-4 h-4" />}>
                      Monitoreo GPS
                    </Button3D>
                  </Link>
                )}
                <Button3D variant="glass" size="sm">Editar</Button3D>
              </div>
            </div>
          </Card3D>
        ))}
      </div>
    </div>
  );
}

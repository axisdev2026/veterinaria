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
  Navigation,
  CheckCircle2,
  Plus,
  User,
  FileText,
  Stethoscope
} from 'lucide-react';

export default function AdminAppointmentsPage() {
  const [filterType, setFilterType] = useState<'all' | 'clinic' | 'home'>('all');

  const appointmentsList = [
    {
      id: '1',
      petName: 'Max',
      petPhoto: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      ownerName: 'Carlos Mendoza',
      phone: '+52 55 1234 5678',
      service: 'Baño de Estética + Vacuna Quíntuple',
      type: 'home_visit',
      address: 'Av. Insurgentes Sur #1204',
      time: '10:30 AM',
      status: 'in_transit',
      cost: '$650.00',
      petId: '1'
    },
    {
      id: '2',
      petName: 'Michi',
      petPhoto: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
      ownerName: 'Laura Gómez',
      phone: '+52 55 9876 5432',
      service: 'Consulta de Especialidad en Clínica',
      type: 'clinic',
      address: 'Sucursal Centro (Recepcion)',
      time: '11:15 AM (Check-In hace 2m)',
      status: 'arrived_at_clinic',
      cost: '$450.00',
      petId: '2'
    }
  ];

  const filtered = appointmentsList.filter(app => {
    if (filterType === 'clinic') return app.type === 'clinic';
    if (filterType === 'home') return app.type === 'home_visit';
    return true;
  });

  return (
    <div className="flex flex-col gap-8 pb-10 font-sans">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarIcon className="w-8 h-8 text-pawsBlue-600" /> Agenda General & Citas
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Programación diaria, notificaciones de llegada a recepción (Check-In) y visitas a domicilio.
          </p>
        </div>

        <Button3D variant="blue" icon={<Plus className="w-4 h-4" />}>
          Agendar Nueva Cita
        </Button3D>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-2 rounded-2xl shadow-sm w-fit border border-slate-100">
        <button
          onClick={() => setFilterType('all')}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all ${
            filterType === 'all' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Todas las Citas
        </button>
        <button
          onClick={() => setFilterType('clinic')}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all ${
            filterType === 'clinic' ? 'bg-pawsBlue-500 text-white shadow-btn-paws' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🏥 En Consultorio ({appointmentsList.filter(a => a.type === 'clinic').length})
        </button>
        <button
          onClick={() => setFilterType('home')}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all ${
            filterType === 'home' ? 'bg-sky-500 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🚗 Visitas a Domicilio ({appointmentsList.filter(a => a.type === 'home_visit').length})
        </button>
      </div>

      {/* Appointments List */}
      <div className="flex flex-col gap-4">
        {filtered.map((app) => (
          <Card3D key={app.id} className="bg-white border border-slate-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-[28px] shadow-clean-card">

            <div className="flex items-start gap-4">
              <img src={app.petPhoto} alt={app.petName} className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-100 shadow-sm shrink-0" />

              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-slate-900">{app.petName}</h3>
                  <Badge3D variant={app.type === 'home_visit' ? 'amber' : 'green'}>
                    {app.type === 'home_visit' ? 'Visita a Domicilio' : 'Consultorio'}
                  </Badge3D>
                  {app.status === 'arrived_at_clinic' && (
                    <Badge3D variant="green" className="animate-bounce">
                      🚨 En Recepción (Check-In)
                    </Badge3D>
                  )}
                </div>

                <p className="text-sm font-extrabold text-pawsBlue-700 mt-1">{app.service}</p>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold mt-1">
                  <User className="w-3.5 h-3.5" /> Dueño: {app.ownerName} ({app.phone})
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium mt-2">
                  <span className="flex items-center gap-1 font-bold">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> {app.time}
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
                <span className="text-xs text-slate-400 font-bold uppercase block">Total Cobro</span>
                <span className="text-xl font-black text-slate-900">{app.cost}</span>
              </div>

              <div className="flex items-center gap-2">
                {app.status === 'arrived_at_clinic' ? (
                  <Link href={`/admin/pets?petId=${app.petId}`}>
                    <Button3D variant="green" size="sm" icon={<Stethoscope className="w-4 h-4" />}>
                      🩺 Iniciar Atención
                    </Button3D>
                  </Link>
                ) : (
                  <Link href={`/admin/pets?petId=${app.petId}`}>
                    <Button3D variant="outline" size="sm" icon={<FileText className="w-4 h-4" />}>
                      Expediente
                    </Button3D>
                  </Link>
                )}
                {app.type === 'home_visit' && (
                  <Link href="/admin/tracking">
                    <Button3D variant="blue" size="sm" icon={<Navigation className="w-4 h-4" />}>
                      GPS
                    </Button3D>
                  </Link>
                )}
              </div>
            </div>
          </Card3D>
        ))}
      </div>
    </div>
  );
}

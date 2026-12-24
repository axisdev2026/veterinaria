'use client';

import React from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Calendar,
  Navigation,
  DollarSign,
  MessageSquare,
  Plus,
  Dog,
  Cat,
  Clock,
  MapPin,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Zap
} from 'lucide-react';

export default function AdminDashboard() {
  const metrics = [
    {
      title: 'Citas de Hoy',
      value: '14',
      subtitle: '4 consultorio, 10 a domicilio',
      icon: Calendar,
      variant: 'green' as const,
      badge: '+3 vs ayer',
    },
    {
      title: 'Visitas a Domicilio',
      value: '6 Activas',
      subtitle: '2 veterinarios en ruta',
      icon: Navigation,
      variant: 'blue' as const,
      badge: 'GPS Vivo',
    },
    {
      title: 'Ventas del Día',
      value: '$8,450.00',
      subtitle: 'Consultas + Medicamentos',
      icon: DollarSign,
      variant: 'amber' as const,
      badge: 'Caja Abierta',
    },
    {
      title: 'WhatsApp & IA',
      value: '2,420 Msjs',
      subtitle: 'Bot conversacional 24/7',
      icon: MessageSquare,
      variant: 'rappi' as const,
      badge: 'Bot Activo',
    },
  ];

  const recentAppointments = [
    {
      id: '1',
      petName: 'Max',
      species: 'Perro (Golden Retriever)',
      owner: 'Carlos Mendoza',
      service: 'Baño + Vacuna Quíntuple',
      type: 'home_visit',
      time: '10:30 AM',
      status: 'in_transit',
      cost: '$650.00',
    },
    {
      id: '2',
      petName: 'Michi',
      species: 'Gato (Persa)',
      owner: 'Laura Gómez',
      service: 'Consulta de Especialidad',
      type: 'clinic',
      time: '11:15 AM',
      status: 'confirmed',
      cost: '$450.00',
    },
    {
      id: '3',
      petName: 'Rocky',
      species: 'Perro (Bulldog Francés)',
      owner: 'Andrea Ruiz',
      service: 'Revisión Médica & Dermatología',
      type: 'home_visit',
      time: '01:00 PM',
      status: 'pending',
      cost: '$800.00',
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            ¡Buenas tardes, Dr. Roberto! 👋
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Resumen en tiempo real del consultorio y servicios a domicilio.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/pets">
            <Button3D variant="green" icon={<Plus className="w-4 h-4" />}>
              Nueva Consulta
            </Button3D>
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <Card3D key={idx} className="bg-white border border-slate-100 p-6 flex flex-col justify-between gap-4 rounded-[28px] shadow-clean-card">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 flex items-center justify-center font-bold shadow-sm">
                  <Icon className="w-6 h-6 text-rappi-500" />
                </div>
                <Badge3D variant={m.variant}>{m.badge}</Badge3D>
              </div>

              <div>
                <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">{m.title}</span>
                <h3 className="text-3xl font-black text-slate-900 mt-1">{m.value}</h3>
                <p className="text-xs text-slate-500 font-bold mt-1">{m.subtitle}</p>
              </div>
            </Card3D>
          );
        })}
      </div>

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Appointments Table */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-vetGreen-600" /> Citas del Día
            </h2>
            <Link href="/admin/appointments" className="text-xs font-black text-rappi-500 flex items-center gap-1">
              Ver todas <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            {recentAppointments.map((app) => (
              <Card3D key={app.id} className="bg-white border border-slate-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-800 font-bold text-lg shrink-0">
                    {app.species.includes('Perro') ? <Dog className="w-6 h-6 text-rappi-500" /> : <Cat className="w-6 h-6 text-sky-500" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-base text-slate-900">{app.petName}</h4>
                      <span className="text-xs font-bold text-slate-400">({app.owner})</span>
                    </div>
                    <p className="text-xs font-bold text-slate-600 mt-0.5">{app.service}</p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 font-bold mt-1">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {app.time}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {app.type === 'home_visit' ? 'Visita a Domicilio' : 'Consultorio'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                  <div className="text-right">
                    <span className="font-black text-slate-900 text-sm block">{app.cost}</span>
                    <Badge3D variant={app.status === 'in_transit' ? 'amber' : 'green'}>
                      {app.status === 'in_transit' ? 'En Camino' : 'Confirmada'}
                    </Badge3D>
                  </div>

                  {app.type === 'home_visit' && (
                    <Link href="/admin/tracking">
                      <Button3D variant="rappi" size="sm" icon={<Navigation className="w-3.5 h-3.5" />}>
                        GPS
                      </Button3D>
                    </Link>
                  )}
                </div>
              </Card3D>
            ))}
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="flex flex-col gap-6">
          <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-5 rounded-[28px] shadow-clean-card">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-rappi-500" /> Acciones Rápidas
            </h3>

            <div className="flex flex-col gap-3">
              <Link href="/admin/pets">
                <Button3D variant="green" fullWidth size="md" icon={<Plus className="w-4 h-4" />}>
                  Nuevo Expediente
                </Button3D>
              </Link>
              <Link href="/admin/finances">
                <Button3D variant="outline" fullWidth size="md" icon={<DollarSign className="w-4 h-4" />}>
                  Registrar Venta
                </Button3D>
              </Link>
              <Link href="/admin/whatsapp">
                <Button3D variant="rappi" fullWidth size="md" icon={<MessageSquare className="w-4 h-4" />}>
                  Promo WhatsApp Masiva
                </Button3D>
              </Link>
            </div>
          </Card3D>
        </div>
      </div>
    </div>
  );
}

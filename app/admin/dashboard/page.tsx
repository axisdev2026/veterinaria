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
  Search,
  ArrowRight
} from 'lucide-react';

export default function AdminDashboard() {
  const metrics = [
    {
      title: 'Citas de Hoy',
      value: '14',
      subtitle: '4 en consultorio, 10 a domicilio',
      icon: Calendar,
      variant: 'brand' as const,
      badge: '+3 vs ayer',
    },
    {
      title: 'Visitas a Domicilio',
      value: '6 Activas',
      subtitle: '2 veterinarios en ruta',
      icon: Navigation,
      variant: 'blue' as const,
      badge: 'GPS en Vivo',
    },
    {
      title: 'Ventas del Día',
      value: '$8,450.00',
      subtitle: 'Consultas + Medicamentos + Estética',
      icon: DollarSign,
      variant: 'amber' as const,
      badge: 'Caja Abierta',
    },
    {
      title: 'WhatsApp & IA',
      value: '2,420 Msjs',
      subtitle: 'Campañas masivas + Bot activo',
      icon: MessageSquare,
      variant: 'purple' as const,
      badge: 'Bot 24/7',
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
    {
      id: '4',
      petName: 'Luna',
      species: 'Gata (Siamesa)',
      owner: 'Fernando Torres',
      service: 'Desparasitación & Uñas',
      type: 'clinic',
      time: '02:30 PM',
      status: 'completed',
      cost: '$320.00',
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            ¡Buenas tardes, Dr. Roberto! 👋
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Resumen en tiempo real del consultorio y visitas a domicilio de hoy.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/pets">
            <Button3D variant="brand" icon={<Plus className="w-4 h-4" />}>
              Nueva Consulta / Paciente
            </Button3D>
          </Link>
        </div>
      </div>

      {/* 3D Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <Card3D key={idx} depth="md" className="flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-3d-md">
                  <Icon className="w-6 h-6 text-brand-400" />
                </div>
                <Badge3D variant={m.variant === 'brand' ? 'emerald' : m.variant === 'blue' ? 'blue' : m.variant === 'amber' ? 'amber' : 'purple'}>
                  {m.badge}
                </Badge3D>
              </div>

              <div>
                <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">{m.title}</span>
                <h3 className="text-3xl font-black text-slate-900 mt-1">{m.value}</h3>
                <p className="text-xs text-slate-500 font-medium mt-1">{m.subtitle}</p>
              </div>
            </Card3D>
          );
        })}
      </div>

      {/* Main Section Grid: Appointments & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Appointments Table */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-600" /> Citas & Visitas de Hoy
            </h2>
            <Link href="/admin/appointments" className="text-xs font-extrabold text-brand-600 hover:text-brand-700 flex items-center gap-1">
              Ver todas <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex flex-col gap-3">
            {recentAppointments.map((app) => (
              <Card3D key={app.id} depth="sm" interactive={true} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-100 to-brand-50 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-lg shrink-0 shadow-sm">
                    {app.species.includes('Perro') ? <Dog className="w-6 h-6" /> : <Cat className="w-6 h-6" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-base text-slate-900">{app.petName}</h4>
                      <span className="text-xs font-semibold text-slate-400">({app.owner})</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600 mt-0.5">{app.service}</p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" /> {app.time}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {app.type === 'home_visit' ? 'Visita a Domicilio' : 'En Consultorio'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-0 border-slate-100">
                  <div className="text-right">
                    <span className="font-black text-slate-900 text-sm block">{app.cost}</span>
                    {app.status === 'in_transit' && (
                      <Badge3D variant="amber" icon={<Navigation className="w-3 h-3 animate-pulse" />}>
                        En Camino
                      </Badge3D>
                    )}
                    {app.status === 'confirmed' && (
                      <Badge3D variant="blue" icon={<CheckCircle2 className="w-3 h-3" />}>
                        Confirmada
                      </Badge3D>
                    )}
                    {app.status === 'pending' && (
                      <Badge3D variant="slate" icon={<AlertCircle className="w-3 h-3" />}>
                        Pendiente
                      </Badge3D>
                    )}
                    {app.status === 'completed' && (
                      <Badge3D variant="emerald" icon={<CheckCircle2 className="w-3 h-3" />}>
                        Finalizada
                      </Badge3D>
                    )}
                  </div>

                  {app.type === 'home_visit' && (
                    <Link href="/admin/tracking">
                      <Button3D variant="blue" size="sm" icon={<Navigation className="w-3.5 h-3.5" />}>
                        GPS
                      </Button3D>
                    </Link>
                  )}
                </div>
              </Card3D>
            ))}
          </div>
        </div>

        {/* Right Col: Quick Access & AI Chatbot Status */}
        <div className="flex flex-col gap-6">
          {/* Quick Actions Panel */}
          <Card3D depth="md" glass={false} className="bg-slate-900 text-white p-6 flex flex-col gap-5">
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-brand-400" /> Acciones Rápidas
            </h3>

            <div className="flex flex-col gap-3">
              <Link href="/admin/pets">
                <Button3D variant="brand" fullWidth size="md" icon={<Plus className="w-4 h-4" />}>
                  Registrar Expediente / Mascota
                </Button3D>
              </Link>
              <Link href="/admin/finances">
                <Button3D variant="amber" fullWidth size="md" icon={<DollarSign className="w-4 h-4" />}>
                  Nueva Venta en Caja
                </Button3D>
              </Link>
              <Link href="/admin/whatsapp">
                <Button3D variant="blue" fullWidth size="md" icon={<MessageSquare className="w-4 h-4" />}>
                  Enviar Promo Masiva (WhatsApp)
                </Button3D>
              </Link>
            </div>
          </Card3D>

          {/* AI WhatsApp Bot Live Activity */}
          <Card3D depth="md" className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-purple-600" /> Bot IA WhatsApp
              </h3>
              <Badge3D variant="purple">Activo 24/7</Badge3D>
            </div>

            <p className="text-xs text-slate-600 font-medium">
              Última interacción automatizada:
            </p>

            <div className="bg-purple-50/80 p-3.5 rounded-2xl border border-purple-200 text-xs text-purple-950 flex flex-col gap-1.5 shadow-inset-3d">
              <div className="flex items-center justify-between font-bold text-purple-900">
                <span>Cliente: María López (+52 55...)</span>
                <span className="text-[10px] text-purple-600">Hace 3 min</span>
              </div>
              <p className="italic text-slate-700">
                &quot;¿Cuánto cuesta la consulta a domicilio con vacuna para mi perro?&quot;
              </p>
              <div className="bg-white/90 p-2 rounded-xl text-purple-900 font-semibold text-[11px] border border-purple-100 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                Respondió cotización y agendó cita preliminar para hoy 04:00 PM.
              </div>
            </div>

            <Link href="/admin/whatsapp">
              <Button3D variant="glass" fullWidth size="sm">
                Ver Conversaciones Completa
              </Button3D>
            </Link>
          </Card3D>
        </div>
      </div>
    </div>
  );
}

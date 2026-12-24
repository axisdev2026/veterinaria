'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Calendar,
  Navigation,
  DollarSign,
  MessageSquare,
  Plus,
  Clock,
  MapPin,
  CheckCircle2,
  ArrowRight,
  Zap,
  BellRing,
  FileText,
  User,
  ShieldCheck
} from 'lucide-react';

export default function AdminDashboard() {
  const [incomingRequests, setIncomingRequests] = useState([
    {
      id: 'req_001',
      petName: 'Max',
      petPhoto: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400',
      ownerName: 'Carlos Mendoza',
      ownerPhoto: 'https://randomuser.me/api/portraits/men/32.jpg',
      service: 'Baño de Estética + Vacuna',
      type: 'home_visit',
      scheduledDate: 'Mié 29 Jul',
      scheduledTime: '16:30 - 17:30',
      assignedVet: 'Dr. Roberto Silva',
      time: 'Justo Ahora',
      status: 'pending_acceptance',
      cost: '$650.00',
      petId: '1'
    },
    {
      id: 'req_002',
      petName: 'Michi',
      petPhoto: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400',
      ownerName: 'Laura Gómez',
      ownerPhoto: 'https://randomuser.me/api/portraits/women/44.jpg',
      service: 'Consulta Médica de Revisión',
      type: 'clinic',
      scheduledDate: 'Jue 30 Jul',
      scheduledTime: '11:00 - 12:00',
      assignedVet: 'Dra. Elena Ramos',
      time: 'Hace 5 min',
      status: 'auto_scheduled',
      cost: '$500.00',
      petId: '2'
    },
  ]);

  const handleAcceptHomeVisit = (id: string) => {
    setIncomingRequests(reqs => reqs.map(r => r.id === id ? { ...r, status: 'accepted' } : r));
  };

  const handleStartTransit = (id: string) => {
    setIncomingRequests(reqs => reqs.map(r => r.id === id ? { ...r, status: 'in_transit' } : r));
  };

  const metrics = [
    { title: 'Citas de Hoy', value: '14', subtitle: '4 consultorio, 10 a domicilio', icon: Calendar, variant: 'blue' as const, badge: '+3 vs ayer' },
    { title: 'Visitas a Domicilio', value: '6 Activas', subtitle: '2 veterinarios en ruta', icon: Navigation, variant: 'blue' as const, badge: 'GPS Vivo' },
    { title: 'Ventas del Día', value: '$8,450.00', subtitle: 'Consultas + Medicamentos', icon: DollarSign, variant: 'amber' as const, badge: 'Caja Abierta' },
    { title: 'WhatsApp & IA', value: '2,420 Msjs', subtitle: 'Bot conversacional 24/7', icon: MessageSquare, variant: 'blue' as const, badge: 'Bot Activo' },
  ];

  return (
    <div className="flex flex-col gap-8 pb-10">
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
            <Button3D variant="blue" icon={<Plus className="w-4 h-4" />}>
              Nuevo Expediente
            </Button3D>
          </Link>
        </div>
      </div>

      {/* --- LIVE ALERTS SECTION --- */}
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <BellRing className="w-5 h-5 text-amber-500 animate-bounce" /> Solicitudes Recientes (Live)
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AnimatePresence>
            {incomingRequests.map((req) => (
              <motion.div
                key={req.id}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="w-full"
              >
                <Card3D className={`bg-white border-2 p-5 flex flex-col gap-4 rounded-[28px] shadow-paws-card transition-all ${
                  req.status === 'pending_acceptance' ? 'border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)]' :
                  req.status === 'accepted' ? 'border-pawsBlue-400' :
                  req.status === 'auto_scheduled' ? 'border-emerald-400' : 'border-slate-200'
                }`}>

                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      {req.type === 'home_visit' ? (
                        <Badge3D variant="amber">🚗 Solicitud a Domicilio</Badge3D>
                      ) : (
                        <Badge3D variant="green">🏥 Cita en Clínica</Badge3D>
                      )}
                      <span className="text-[10px] font-bold text-slate-400">{req.time}</span>
                    </div>

                    {req.status === 'pending_acceptance' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-amber-600 animate-pulse">
                        <Clock className="w-3.5 h-3.5" /> Esperando Aceptación
                      </span>
                    )}
                    {req.status === 'auto_scheduled' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-emerald-600">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Auto-Agendado
                      </span>
                    )}
                    {req.status === 'accepted' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-pawsBlue-600">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aceptado
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative w-14 h-14">
                        <img src={req.petPhoto} alt={req.petName} className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm absolute top-0 left-0 z-10" />
                        <img src={req.ownerPhoto} alt={req.ownerName} className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm absolute bottom-0 right-0 z-20" />
                      </div>

                      <div>
                        <h3 className="font-black text-lg text-slate-900">{req.petName}</h3>
                        <div className="flex items-center gap-1 text-xs text-slate-500 font-bold">
                          <User className="w-3 h-3" /> Dueño: {req.ownerName}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="block font-black text-lg text-pawsBlue-600">{req.cost}</span>
                      <span className="text-[10px] font-bold text-slate-400">Total a cobrar</span>
                    </div>
                  </div>

                  {/* Scheduling Info */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-2 mt-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Calendar className="w-4 h-4 text-pawsBlue-500" /> {req.scheduledDate}
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Clock className="w-4 h-4 text-pawsBlue-500" /> {req.scheduledTime}
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2 flex items-center justify-between mt-1">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400">
                        <img src={req.ownerPhoto} className="w-5 h-5 rounded-full opacity-50" alt="" />
                        <span>Vet: {req.assignedVet}</span>
                      </div>

                      <Link href={`/admin/pets?petId=${req.petId}`}>
                        <button className="text-[10px] font-black text-pawsBlue-600 flex items-center gap-1 hover:underline">
                          <FileText className="w-3 h-3" /> Ver Historial
                        </button>
                      </Link>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    {req.status === 'pending_acceptance' && (
                      <>
                        <Button3D variant="outline" fullWidth size="md">
                          Rechazar
                        </Button3D>
                        <Button3D variant="blue" fullWidth size="md" icon={<CheckCircle2 className="w-4 h-4" />} onClick={() => handleAcceptHomeVisit(req.id)}>
                          Aceptar Pedido
                        </Button3D>
                      </>
                    )}

                    {req.status === 'accepted' && (
                      <Button3D variant="blue" fullWidth size="md" icon={<Navigation className="w-4 h-4" />} onClick={() => handleStartTransit(req.id)}>
                        Marcar: "En Camino al Domicilio"
                      </Button3D>
                    )}

                    {req.status === 'in_transit' && (
                      <div className="w-full bg-sky-50 text-sky-700 font-black text-xs p-3 rounded-2xl flex items-center justify-center gap-2 border border-sky-200">
                        <Navigation className="w-4 h-4 animate-pulse" /> Veterinario en Camino (GPS Activo)
                      </div>
                    )}

                    {req.status === 'auto_scheduled' && (
                      <div className="w-full bg-emerald-50 text-emerald-700 font-black text-xs p-3 rounded-2xl flex items-center justify-center gap-2 border border-emerald-200">
                        <ShieldCheck className="w-4 h-4" /> El cliente pasará al consultorio.
                      </div>
                    )}
                  </div>

                </Card3D>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-4">
        {metrics.map((m, idx) => {
          const Icon = m.icon;
          return (
            <Card3D key={idx} className="bg-white border border-slate-100 p-6 flex flex-col justify-between gap-4 rounded-[28px] shadow-clean-card">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-pawsBlue-50 border border-pawsBlue-100 text-pawsBlue-600 flex items-center justify-center font-bold shadow-sm">
                  <Icon className="w-6 h-6" />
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
    </div>
  );
}

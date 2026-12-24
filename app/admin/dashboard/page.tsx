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
  CheckCircle2,
  BellRing,
  FileText,
  User,
  ShieldCheck,
  Car,
  Zap,
  Stethoscope
} from 'lucide-react';
import { AppointmentsProvider, useAppointments } from '@/lib/AppointmentsContext';

function AdminDashboardContent() {
  const [incomingRequests, setIncomingRequests] = useState<{
    id: string;
    petName: string;
    petPhoto: string;
    ownerName: string;
    ownerPhoto: string;
    service: string;
    type: string;
    scheduledDate: string;
    scheduledTime: string;
    assignedVet: string;
    assignedDriver: string | null;
    time: string;
    status: string;
    cost: string;
    petId: string;
  }[]>([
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
      assignedDriver: null, // Driver not assigned yet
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
      service: 'Consulta Médica en Clínica',
      type: 'clinic',
      scheduledDate: 'Hoy (Ahora)',
      scheduledTime: '17:00 - 18:00',
      assignedVet: 'Dra. Elena Ramos',
      assignedDriver: null,
      time: 'Check-In Hace 2 min',
      status: 'arrived_at_clinic',
      cost: '$500.00',
      petId: '2'
    }
  ]);

  const router = React.useMemo(() => null, []);

  const { assignDriver } = useAppointments();
  const [driverAssignNotice, setDriverAssignNotice] = useState<string | null>(null);

  const handleAcceptHomeVisit = (id: string) => {
    setIncomingRequests(reqs => reqs.map(r => r.id === id ? { ...r, status: 'accepted' } : r));
  };

  const handleAssignDriver = (id: string) => {
    // Sincronizar asignación en tiempo real con AppointmentsContext
    assignDriver('1', {
      id: 'd1',
      name: 'Mario López',
      unit: 'Unidad 1',
      plates: 'JX-1920',
      photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg',
      phone: '+52 55 1234 5678',
      lat: 19.3920,
      lng: -99.1720
    });

    setIncomingRequests(reqs => reqs.map(r => r.id === id ? {
      ...r,
      status: 'in_transit',
      assignedDriver: 'Mario López (Unidad 1 - JX-1920)'
    } : r));

    setDriverAssignNotice('⚡ Chofer Mario López asignado (Unidad 1). Sincronizado en vivo con la app del cliente y chofer.');
    setTimeout(() => setDriverAssignNotice(null), 5000);
  };

  const handlePickedUp = (id: string) => {
    setIncomingRequests(reqs => reqs.map(r => r.id === id ? { ...r, status: 'picked_up' } : r));
  };

  const metrics = [
    { title: 'Citas de Hoy', value: '14', subtitle: '4 consultorio, 10 a domicilio', icon: Calendar, variant: 'blue' as const, badge: '+3 vs ayer' },
    { title: 'Visitas a Domicilio', value: '6 Activas', subtitle: '2 unidades en ruta', icon: Navigation, variant: 'blue' as const, badge: 'GPS Vivo' },
    { title: 'Ventas del Día', value: '$8,450.00', subtitle: 'Consultas + Medicamentos', icon: DollarSign, variant: 'amber' as const, badge: 'Caja Abierta' },
    { title: 'WhatsApp & IA', value: '2,420 Msjs', subtitle: 'Bot conversacional 24/7', icon: MessageSquare, variant: 'blue' as const, badge: 'Bot Activo' },
  ];

  return (
    <div className="flex flex-col gap-8 pb-10 relative">
      {/* NOTIFICACION EN VIVO REGLA DE 3KM */}
      {driverAssignNotice && (
        <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border-2 border-emerald-400 flex items-center gap-3 animate-in fade-in duration-200">
          <Zap className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-black">{driverAssignNotice}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            ¡Buenas tardes, Dr. Roberto! 👋
          </h1>
          <p className="text-slate-500 font-bold text-sm mt-1">
            Gestión de servicios médicos y unidades móviles.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/admin/pets?openNew=true">
            <Button3D variant="blue" icon={<Plus className="w-4 h-4" />}>
              Nuevo Expediente
            </Button3D>
          </Link>
        </div>
      </div>

      {/* --- LIVE ALERTS SECTION --- */}
      <div className="flex flex-col gap-4">
        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
          <BellRing className="w-5 h-5 text-amber-500 animate-bounce" /> Operación en Vivo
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
                  req.status === 'in_transit' ? 'border-sky-400' :
                  req.status === 'picked_up' ? 'border-emerald-400' : 'border-slate-200'
                }`}>

                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <Badge3D variant={req.type === 'clinic' ? 'green' : 'amber'}>
                        {req.type === 'clinic' ? '🏥 Consulta en Clínica' : '🚗 Solicitud a Domicilio'}
                      </Badge3D>
                      <span className="text-[10px] font-bold text-slate-400">{req.time}</span>
                    </div>

                    {req.status === 'arrived_at_clinic' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-emerald-600 animate-bounce bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 🚨 ¡PACIENTE EN RECEPCIÓN!
                      </span>
                    )}
                    {req.status === 'pending_acceptance' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-amber-600 animate-pulse">
                        <Clock className="w-3.5 h-3.5" /> Esperando Aceptación
                      </span>
                    )}
                    {req.status === 'accepted' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-pawsBlue-600">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aceptado (Sin Chofer)
                      </span>
                    )}
                    {req.status === 'in_transit' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-sky-600 animate-pulse">
                        <Navigation className="w-3.5 h-3.5" /> En Camino por la Mascota
                      </span>
                    )}
                    {req.status === 'picked_up' && (
                      <span className="flex items-center gap-1 text-[11px] font-black text-emerald-600">
                        <ShieldCheck className="w-3.5 h-3.5" /> Mascota en Atención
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
                      <span className="text-[10px] font-bold text-slate-400">Cobro</span>
                    </div>
                  </div>

                  {/* Scheduling Info */}
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex flex-col gap-2 mt-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <Calendar className="w-4 h-4 text-pawsBlue-500" /> {req.scheduledDate} ({req.scheduledTime})
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2 flex items-center justify-between mt-1">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                          <img src="https://randomuser.me/api/portraits/men/32.jpg" alt={req.assignedVet} className="w-6 h-6 rounded-full object-cover border border-slate-200" />
                          <span>Vet: <strong className="text-slate-900">{req.assignedVet}</strong></span>
                        </div>
                        {req.assignedDriver && (
                          <div className="flex items-center gap-2 text-xs font-bold text-sky-700">
                            <img src="https://randomuser.me/api/portraits/men/44.jpg" alt={req.assignedDriver} className="w-6 h-6 rounded-full object-cover border border-sky-300" />
                            <span>Unidad: <strong className="text-sky-900">{req.assignedDriver}</strong></span>
                          </div>
                        )}
                      </div>

                      <Link href={`/admin/pets?petId=${req.petId}`}>
                        <button className="text-[10px] font-black text-pawsBlue-600 flex items-center gap-1 hover:underline">
                          <FileText className="w-3 h-3" /> Historial Clínico
                        </button>
                      </Link>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    {req.status === 'arrived_at_clinic' && (
                      <Link href={`/admin/pets?petId=${req.petId}`} className="w-full">
                        <Button3D variant="green" fullWidth size="md" icon={<Stethoscope className="w-4 h-4" />}>
                          🩺 Iniciar Atención (Atendiendo)
                        </Button3D>
                      </Link>
                    )}

                    {req.status === 'pending_acceptance' && (
                      <Button3D variant="blue" fullWidth size="md" icon={<CheckCircle2 className="w-4 h-4" />} onClick={() => handleAcceptHomeVisit(req.id)}>
                        Aceptar Pedido
                      </Button3D>
                    )}

                    {req.status === 'accepted' && (
                      <Button3D variant="blue" fullWidth size="md" icon={<Car className="w-4 h-4" />} onClick={() => handleAssignDriver(req.id)}>
                        Asignar Repartidor / Unidad Móvil
                      </Button3D>
                    )}

                    {req.status === 'in_transit' && (
                      <Button3D variant="blue" fullWidth size="md" icon={<ShieldCheck className="w-4 h-4" />} onClick={() => handlePickedUp(req.id)}>
                        Mascota Recogida (Iniciar Atención)
                      </Button3D>
                    )}

                    {req.status === 'picked_up' && (
                      <div className="w-full bg-emerald-50 text-emerald-700 font-black text-xs p-3 rounded-2xl flex items-center justify-center gap-2 border border-emerald-200">
                        <CheckCircle2 className="w-4 h-4" /> Mascota en atención médica/estética.
                      </div>
                    )}
                  </div>

                </Card3D>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <AppointmentsProvider>
      <AdminDashboardContent />
    </AppointmentsProvider>
  );
}

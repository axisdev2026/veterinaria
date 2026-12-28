'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Icon3D } from '@/components/ui/Icon3D';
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
  Sparkles,
  Heart,
  ChevronLeft,
  Navigation,
  Building2,
  Car,
  Clock,
  MapPin
} from 'lucide-react';
import { AppointmentsProvider, useAppointments } from '@/lib/AppointmentsContext';

function ClientPetsContent() {
  const [activePetId, setActivePetId] = useState('1');
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

  // Mock Promotional Banners (From Supabase logic)
  const promotionalBanners = [
    {
      id: '1',
      title: '20% OFF Baño a Domicilio',
      desc: 'Este fin de semana para perros y gatos.',
      imgUrl: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&q=80&w=800',
      actionUrl: '/client/request-service?service=grooming'
    },
    {
      id: '2',
      title: 'Descuento en Alimento Premium',
      desc: 'Compra 2 bultos Pro Plan y lleva premios.',
      imgUrl: 'https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&q=80&w=800',
      actionUrl: '/client/shop'
    }
  ];

  // Auto-slide banners
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBannerIndex((prev) => (prev + 1) % promotionalBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [promotionalBanners.length]);

  const pets = [
    {
      id: '1',
      name: 'Max',
      species: 'dog',
      breed: 'Labrador Retriever',
      age: '5 meses',
      weight: '12 kg',
      photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=800',
      status: 'Saludable',
      healthScore: 98,
      activePrescription: {
        medication: 'Amoxicilina 250mg',
        dosage: '1 pastilla cada 12 horas',
        nextDose: '08:00 PM (En 2 hrs)',
      },
      nextVaccine: '15 Mar 2026 (Rabia)',
      lastConsultation: '12 Ene 2026',
    },
    {
      id: '2',
      name: 'Michi',
      species: 'cat',
      breed: 'Persa Blanco',
      age: '2 años',
      weight: '4.2 kg',
      photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=800',
      status: 'En tratamiento',
      healthScore: 88,
      activePrescription: null,
      nextVaccine: '10 Abr 2026 (Triple)',
      lastConsultation: '20 Dic 2025',
    },
  ];

  const { appointments, switchAppointmentModality } = useAppointments();
  const activeAppointments = appointments.filter(a => a.status !== 'completed');
  const currentPet = pets.find(p => p.id === activePetId) || pets[0];

  return (
    <div className="flex flex-col gap-5 text-slate-900 font-sans">

      {/* 1. Header Banner & Sync Notification */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Heart className="w-6 h-6 text-pawsBlue-500 fill-pawsBlue-500" /> Mis Mascotas
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5">
              Expediente médico y carnet de salud sincronizado.
            </p>
          </div>

          <Badge3D variant="blue" icon={<Sparkles className="w-3.5 h-3.5" />}>
            VetCare Paws
          </Badge3D>
        </div>

        {/* --- SECCION DE CITAS Y SERVICIOS EN PROGRESO --- */}
        {activeAppointments.length > 0 && (
          <div className="flex flex-col gap-3 bg-slate-900 text-white p-5 rounded-[28px] shadow-2xl border-2 border-pawsBlue-400 relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Navigation className="w-5 h-5 text-emerald-400 animate-pulse" />
                <h2 className="text-base font-black text-white">Mis Citas en Progreso ({activeAppointments.length})</h2>
              </div>
              <Badge3D variant="green" className="text-[9px]">Sincronizado Vivo</Badge3D>
            </div>

            <div className="flex flex-col gap-3">
              {activeAppointments.map((app) => (
                <div key={app.id} className="bg-slate-800/90 border border-slate-700 p-4 rounded-2xl flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img src={app.petPhoto} alt={app.petName} className="w-10 h-10 rounded-xl object-cover border border-amber-400 shrink-0" />
                      <div>
                        <h4 className="font-black text-sm text-white">{app.petName} <span className="text-xs text-slate-400 font-bold">({app.service})</span></h4>
                        <span className="text-[10px] text-slate-300 font-bold block">{app.scheduledDate} • {app.scheduledTime}</span>
                      </div>
                    </div>

                    <Badge3D variant={app.type === 'home_visit' ? 'amber' : 'green'} className="text-[9px]">
                      {app.type === 'home_visit' ? '🚗 A Domicilio' : '🏥 En Consultorio'}
                    </Badge3D>
                  </div>

                  {/* Estado de la Cita */}
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-bold text-slate-300 flex items-center justify-between">
                    <span>Estado: <strong className="text-emerald-400">{
                      app.status === 'pending_assignment' ? '⏳ Asignando Chofer' :
                      app.status === 'driver_assigned' ? '🚗 Chofer Asignado' :
                      app.status === 'in_transit' ? '🚗 En Camino' :
                      app.status === 'arrived_at_home' ? '📍 Afuera de tu Casa' :
                      app.status === 'picked_up' ? '🐾 Mascota Recogida (En Traslado)' :
                      app.status === 'arrived_at_clinic' ? '🏥 En Recepción' :
                      app.status === 'in_consultation' ? '🩺 En Atención Médica' : app.status
                    }</strong></span>
                    <span className="text-white font-mono font-black">{app.cost}</span>
                  </div>

                  {/* BOTONES DE CAMBIO BIDIRECCIONAL EN LA CITA ACTIVA */}
                  <div className="flex gap-2">
                    {app.type === 'clinic' ? (
                      <button
                        type="button"
                        onClick={() => switchAppointmentModality(app.id, 'home_visit')}
                        className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
                      >
                        🚗 Cambiar a Recolección a Domicilio (+ $150 MXN)
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => switchAppointmentModality(app.id, 'clinic')}
                        className="flex-1 bg-slate-100 hover:bg-white text-slate-900 font-black text-xs py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
                      >
                        🏥 Cambiar a Llevar Yo Mismo a Sucursal (- $150 MXN)
                      </button>
                    )}

                    <Link href={`/client/tracking/${app.id}`}>
                      <button className="bg-pawsBlue-500 hover:bg-pawsBlue-600 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-md">
                        Ver Mapa ➔
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NOTIFICACION DE SINCRONIZACION AUTOMATICA CLINICA ↔ CLIENTE */}
        <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl flex items-center gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs font-bold">
            ✓
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-black text-emerald-900">¡Expedientes Sincronizados con la Clínica!</span>
            <span className="text-[10px] font-bold text-emerald-700 leading-tight">
              Identificamos tu cuenta y hemos vinculado tus mascotas y recetas registradas previamente en la clínica.
            </span>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC PROMO SLIDER (Rappi / Uber Eats Style) */}
      <div className="relative w-full h-40 rounded-[28px] overflow-hidden shadow-paws-card border border-pawsBlue-100 group">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentBannerIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
          >
            <Link href={promotionalBanners[currentBannerIndex].actionUrl}>
              <div className="w-full h-full relative cursor-pointer">
                <img
                  src={promotionalBanners[currentBannerIndex].imgUrl}
                  alt="Promo"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-900/80 via-slate-900/40 to-transparent" />

                <div className="absolute top-0 left-0 bottom-0 p-5 flex flex-col justify-center w-2/3">
                  <Badge3D variant="blue" className="w-fit mb-2 text-[10px] py-0 px-2 bg-pawsBlue-500 border-pawsBlue-400 text-white">Promo</Badge3D>
                  <h3 className="text-lg font-black text-white leading-tight drop-shadow-md">
                    {promotionalBanners[currentBannerIndex].title}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-200 mt-1 line-clamp-2">
                    {promotionalBanners[currentBannerIndex].desc}
                  </p>
                </div>
              </div>
            </Link>
          </motion.div>
        </AnimatePresence>

        {/* Slider Dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
          {promotionalBanners.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-all ${idx === currentBannerIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/50'}`}
            />
          ))}
        </div>
      </div>

      {/* 3. Filter Pills Category Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {pets.map((p) => {
          const isSelected = p.id === activePetId;
          return (
            <button
              key={p.id}
              onClick={() => setActivePetId(p.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-black text-xs transition-all shrink-0 ${
                isSelected
                  ? 'bg-pawsBlue-500 text-white shadow-paws-blue scale-105'
                  : 'bg-white text-slate-600 border border-pawsBlue-100 hover:bg-pawsBlue-50'
              }`}
            >
              <span>{p.species === 'dog' ? '🐶' : '🐱'}</span>
              <span>{p.name}</span>
            </button>
          );
        })}
        <button className="flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-pawsBlue-100 text-pawsBlue-600 font-bold text-xs shrink-0 hover:bg-pawsBlue-50">
          <Plus className="w-3.5 h-3.5" /> Agregar
        </button>
      </div>

      {/* 4. BORDERLESS PET HERO CARD */}
      <div className="bg-white rounded-[32px] p-5 border border-pawsBlue-100/80 shadow-paws-card flex flex-col gap-4 relative overflow-hidden">

        <div className="relative w-full h-56 rounded-2xl overflow-hidden shadow-md">
          <img
            src={currentPet.photoUrl}
            alt={currentPet.name}
            className="w-full h-full object-cover border-0 outline-none transform hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent pointer-events-none" />

          <div className="absolute top-3 left-3">
            <Badge3D variant="white" icon={<Sparkles className="w-3 h-3 text-pawsBlue-500" />}>
              {currentPet.species === 'dog' ? '🐶 Perro' : '🐱 Gato'}
            </Badge3D>
          </div>
          <div className="absolute top-3 right-3">
            <div className="px-3 py-1 rounded-full bg-emerald-500 text-white font-black text-xs shadow-md flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{currentPet.status}</span>
            </div>
          </div>
          <div className="absolute bottom-3 left-4 text-white">
            <h3 className="text-2xl font-black text-white leading-tight drop-shadow-md">{currentPet.name}</h3>
            <p className="text-xs font-bold text-slate-200 opacity-90">{currentPet.breed} • {currentPet.age} • {currentPet.weight}</p>
          </div>
        </div>

        {currentPet.activePrescription && (
          <div className="bg-pawsBlue-50/80 border border-pawsBlue-100 p-3.5 rounded-2xl flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs font-black text-pawsBlue-800">
              <span className="flex items-center gap-1.5">
                <Pill className="w-4 h-4 text-pawsBlue-500" /> Dosis Pendiente:
              </span>
              <span className="text-[10px] bg-white text-pawsBlue-700 px-2.5 py-0.5 rounded-full font-black border border-pawsBlue-200">
                {currentPet.activePrescription.nextDose}
              </span>
            </div>
            <p className="font-extrabold text-xs text-slate-900 mt-1">{currentPet.activePrescription.medication}</p>
            <p className="text-[11px] text-slate-600 font-medium">{currentPet.activePrescription.dosage}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <Syringe className="w-4 h-4 text-pawsBlue-500 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Próx. Vacuna</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.nextVaccine}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-pawsBlue-600 shrink-0" />
            <div>
              <span className="text-[9px] font-black text-slate-400 uppercase block">Última Consulta</span>
              <span className="font-extrabold text-slate-800 text-[11px] truncate block">{currentPet.lastConsultation}</span>
            </div>
          </div>
        </div>

        <Link href="/client/request-service">
          <Button3D variant="blue" fullWidth size="lg" icon={<ChevronRight className="w-5 h-5" />}>
            Solicitar Servicio para {currentPet.name}
          </Button3D>
        </Link>
      </div>

      {/* 5. BOXEE-STYLE SERVICES MENU SECTION */}
      <div className="flex flex-col gap-3 pt-2">
        <h2 className="text-base font-black text-slate-900 tracking-tight">Pedir Servicios</h2>

        <Link href={`/client/request-service?petId=${currentPet.id}&service=home_visit`}>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="domicilio" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Visita a Domicilio Express
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  El veterinario acude a tu casa.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

        <Link href={`/client/request-service?petId=${currentPet.id}&service=clinic`}>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="consulta" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Consulta Médica en Clínica
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Atención médica presencial.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

        <Link href={`/client/request-service?petId=${currentPet.id}&service=grooming`}>
          <motion.div
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white p-4 rounded-2xl border border-pawsBlue-100 shadow-sm flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <Icon3D type="bano" size="lg" />
              <div>
                <h3 className="font-black text-base text-slate-900 group-hover:text-pawsBlue-600 transition-colors">
                  Baño & Estética
                </h3>
                <p className="text-xs text-slate-500 font-semibold mt-0.5">
                  Secado, corte de uñas y aroma.
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-pawsBlue-500 transition-colors" />
          </motion.div>
        </Link>

      </div>
    </div>
  );
}

export default function ClientPetsPage() {
  return (
    <AppointmentsProvider>
      <ClientPetsContent />
    </AppointmentsProvider>
  );
}

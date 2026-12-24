'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { BranchesProvider, useBranches } from '@/lib/BranchesContext';
import BuscadorDireccionMaps, { DireccionCompleta } from '@/components/mapa/BuscadorDireccionMaps';
import {
  MapPin,
  CheckCircle2,
  DollarSign,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Calendar,
  Clock,
  UserCircle,
  Compass
} from 'lucide-react';

function RequestServiceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Step Control (Now 5 steps)
  const [step, setStep] = useState(1);

  // Data State
  const [selectedPetId, setSelectedPetId] = useState<string | null>(searchParams.get('petId'));
  const [locationType, setLocationType] = useState<'home' | 'clinic' | null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [addMedication, setAddMedication] = useState(false);

  // GPS Location & Real-time ETA State (Conectado a Sucursal Activa Persistente)
  const { activeBranch } = useBranches();
  const branchLat = activeBranch.lat;
  const branchLng = activeBranch.lng;
  const branchName = activeBranch.name;

  const [userLocation, setUserLocation] = useState<DireccionCompleta>({
    lat: 19.3824,
    lng: -99.1762,
    formatted_address: 'Av. Insurgentes Sur #1204, Del Valle, CDMX'
  });

  // Real-time calculation of distance (km) and estimated arrival time (ETA in mins)
  const userLatVal = userLocation.lat || 19.3824;
  const userLngVal = userLocation.lng || -99.1762;
  const distanceKm = Math.max(
    1.2,
    Math.sqrt(
      Math.pow((userLatVal - branchLat) * 111, 2) +
      Math.pow((userLngVal - branchLng) * 111, 2)
    )
  );
  const etaMinutesMin = Math.round(distanceKm * 2.8 + 6);
  const etaMinutesMax = etaMinutesMin + 7;

  // NEW: Scheduling & Vet Preference State
  const [selectedDate, setSelectedDate] = useState('29');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('16:30 - 17:30');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'online'>('cash');
  const [selectedVetId, setSelectedVetId] = useState('v1');
  const [showVetSelectModal, setShowVetSelectModal] = useState(false);

  const availableVets = [
    { id: 'v1', name: 'Dr. Roberto Silva', role: 'Especialista Cirugía', photoUrl: 'https://randomuser.me/api/portraits/men/32.jpg' },
    { id: 'v2', name: 'Dra. Ana López', role: 'Medicina General', photoUrl: 'https://randomuser.me/api/portraits/women/44.jpg' },
    { id: 'v3', name: 'Dra. Elena Ramos', role: 'Dermatología', photoUrl: 'https://randomuser.me/api/portraits/women/33.jpg' },
    { id: 'any', name: 'Cualquier Médico Disponible', role: 'Asignación rápida por clínica', photoUrl: 'https://randomuser.me/api/portraits/lego/1.jpg' },
  ];

  const currentVet = availableVets.find(v => v.id === selectedVetId) || availableVets[0];

  const [confirmed, setConfirmed] = useState(false);

  // Mock Pets Data
  const userPets = [
    { id: '1', name: 'Max', breed: 'Golden Retriever', photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400', species: 'dog', age: '3 yrs' },
    { id: '2', name: 'Michi', breed: 'Persa Blanco', photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400', species: 'cat', age: '2 yrs' },
  ];

  // Services Catalog
  const servicesCatalog = [
    { id: 'grooming', title: 'Baño & Estética Completa', desc: 'Secado, corte de uñas, limpieza de oídos', price: 450.0, icon: '🧼' },
    { id: 'consultation', title: 'Consulta Médica General', desc: 'Revisión física, diagnóstico y receta', price: 500.0, icon: '🩺' },
    { id: 'vaccine', title: 'Vacunación / Desparasitación', desc: 'Aplicación de dosis y firma de carnet', price: 350.0, icon: '💉' },
  ];

  // Mock Calendar Days
  const calendarDays = [
    { day: 'Wed', date: '29' },
    { day: 'Thu', date: '30' },
    { day: 'Fri', date: '31' },
    { day: 'Sat', date: '01' },
    { day: 'Sun', date: '02' },
    { day: 'Mon', date: '03' },
  ];

  // Mock Time Slots
  const timeSlots = [
    { time: '09:00 - 10:00', label: '2 VETS', status: 'available' },
    { time: '11:00 - 12:00', label: 'FULL', status: 'full' },
    { time: '13:30 - 14:30', label: '1 VET', status: 'available' },
    { time: '16:30 - 17:30', label: 'SELECTED', status: 'selected' },
    { time: '18:00 - 19:00', label: '2 VETS', status: 'available' },
    { time: '20:00 - 21:00', label: 'FULL', status: 'full' },
  ];

  // Auto-advance if petId was provided in URL
  useEffect(() => {
    if (searchParams.get('petId') && step === 1) {
      setStep(2);
    }
  }, [searchParams]);

  const toggleService = (serviceId: string) => {
    if (selectedServices.includes(serviceId)) {
      setSelectedServices(selectedServices.filter(id => id !== serviceId));
    } else {
      setSelectedServices([...selectedServices, serviceId]);
    }
  };

  const servicesTotal = selectedServices.reduce((sum, id) => {
    const srv = servicesCatalog.find(s => s.id === id);
    return sum + (srv?.price || 0);
  }, 0);

  const homeServiceFee = locationType === 'home' ? 150.0 : 0.0;
  const medicationCost = addMedication ? 180.0 : 0.0;
  const subtotal = servicesTotal + homeServiceFee + medicationCost;
  const taxRate = 0.16; // 16% IVA México
  const taxAmount = subtotal * taxRate;
  const totalCost = subtotal + taxAmount;

  const selectedPet = userPets.find(p => p.id === selectedPetId);

  const variants = {
    enter: { x: 20, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -20, opacity: 0 },
  };

  if (confirmed) {
    return (
      <div className="flex flex-col gap-6 py-10">
        <Card3D className="bg-white border border-pawsBlue-100 p-8 flex flex-col items-center text-center gap-6 max-w-md mx-auto rounded-[32px] shadow-paws-card">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-500 text-emerald-500 flex items-center justify-center shadow-md animate-bounce">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-slate-900 leading-tight">¡Servicio Agendado!</h2>
            <p className="text-slate-500 text-sm font-medium mt-2 leading-relaxed">
              El Dr. Roberto Silva atenderá a <strong>{selectedPet?.name}</strong> el {selectedDate} a las {selectedTimeSlot}.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 w-full text-xs text-slate-700 flex flex-col gap-2 text-left font-bold">
            <div className="flex justify-between items-center">
              <span>Subtotal:</span>
              <span className="font-bold text-slate-800">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>IVA (16%):</span>
              <span className="font-bold text-slate-700">${taxAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center border-t border-slate-200 pt-2 mt-1">
              <span>Total final:</span>
              <span className="font-black text-pawsBlue-600 text-lg">${totalCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span>Modalidad:</span>
              <span className="text-emerald-600">{locationType === 'home' ? '🚗 A Domicilio' : '🏥 En Clínica'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span>Método de Pago:</span>
              <span className="text-pawsBlue-700 font-extrabold">
                {paymentMethod === 'cash' && '💵 Efectivo al recibir'}
                {paymentMethod === 'card' && '💳 Terminal al recibir'}
                {paymentMethod === 'online' && '⚡ Pago en Línea'}
              </span>
            </div>
          </div>

          <Link href="/client/tracking/1" className="w-full mt-2">
            <Button3D variant="blue" fullWidth size="lg" icon={<Navigation className="w-5 h-5" />}>
              Ver Estado y Rastreo GPS
            </Button3D>
          </Link>
        </Card3D>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Wizard Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-slate-600 hover:text-pawsBlue-600 border border-slate-200"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
              {step === 1 && '¿A quién vamos a atender?'}
              {step === 2 && 'Modalidad de Atención'}
              {step === 3 && 'Selecciona los Servicios'}
              {step === 4 && 'Agenda la Visita'}
              {step === 5 && 'Resumen de Pago'}
            </h1>
            <p className="text-slate-500 text-[11px] font-black uppercase mt-0.5 tracking-widest">
              Paso {step} de 5
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
          <div
            className="h-full bg-gradient-to-r from-pawsBlue-500 to-skyCyan-500 transition-all duration-300 ease-out"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: Select Pet */}
        {step === 1 && (
          <motion.div
            key="step1"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            <div className="grid grid-cols-2 gap-4">
              {userPets.map((pet) => {
                const isSelected = selectedPetId === pet.id;
                return (
                  <button
                    key={pet.id}
                    onClick={() => setSelectedPetId(pet.id)}
                    className={`relative rounded-3xl p-3 border-2 flex flex-col items-center gap-3 transition-all text-center overflow-hidden ${
                      isSelected
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                        : 'bg-white border-slate-100 hover:border-pawsBlue-200 shadow-sm'
                    }`}
                  >
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-pawsBlue-500 flex items-center justify-center text-white shadow-sm z-10">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    )}
                    <img
                      src={pet.photoUrl}
                      alt={pet.name}
                      className="w-20 h-20 rounded-full object-cover shadow-sm border-2 border-white"
                    />
                    <div>
                      <span className="block font-black text-slate-900 text-sm">{pet.name}</span>
                      <span className="text-[10px] text-slate-500 font-bold">{pet.breed}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <Button3D
                variant="blue"
                fullWidth
                size="lg"
                disabled={!selectedPetId}
                onClick={() => setStep(2)}
                icon={<ArrowRight className="w-5 h-5" />}
                className={!selectedPetId ? 'opacity-50 cursor-not-allowed' : ''}
              >
                Siguiente
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Location */}
        {step === 2 && (
          <motion.div
            key="step2"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setLocationType('home')}
                className={`p-5 rounded-[28px] border-2 flex flex-col items-center gap-3 text-center transition-all ${
                  locationType === 'home'
                    ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                    : 'bg-white border-slate-100 hover:border-pawsBlue-200 shadow-sm'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm border border-slate-100">
                  🚗
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900">A Domicilio</span>
                  <span className="text-[10px] text-pawsBlue-600 font-bold mt-1 block leading-tight">Rastreo GPS en vivo</span>
                </div>
              </button>

              <button
                onClick={() => setLocationType('clinic')}
                className={`p-5 rounded-[28px] border-2 flex flex-col items-center gap-3 text-center transition-all ${
                  locationType === 'clinic'
                    ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                    : 'bg-white border-slate-100 hover:border-pawsBlue-200 shadow-sm'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm border border-slate-100">
                  🏥
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900">En Clínica</span>
                  <span className="text-[10px] text-slate-500 font-bold mt-1 block leading-tight">Sin costo extra</span>
                </div>
              </button>
            </div>

            {/* MAPA Y CÁLCULO DE TIEMPO ESTIMADO (ETA) AL ELEGIR A DOMICILIO */}
            {locationType === 'home' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-200">
                <Card3D className="bg-emerald-50/70 border border-emerald-200 p-4 rounded-3xl shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
                      <Navigation className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wide block">Tiempo Estimado de Llegada (ETA)</span>
                      <span className="text-sm font-black text-slate-900 block">
                        🚗 {etaMinutesMin} - {etaMinutesMax} min <span className="text-slate-500 font-bold text-xs">({distanceKm.toFixed(1)} km de {branchName})</span>
                      </span>
                    </div>
                  </div>
                  <Badge3D variant="green" className="text-[9px]">Calculado</Badge3D>
                </Card3D>

                <BuscadorDireccionMaps
                  label="Confirma tu Ubicación con Google Maps & Places (Estilo Boxee)"
                  centroInicial={{ lat: userLatVal, lng: userLngVal }}
                  onChange={(datos) => setUserLocation(datos)}
                  alturaMapa={260}
                />
              </div>
            )}

            <div className="mt-2">
              <Button3D
                variant="blue"
                fullWidth
                size="lg"
                disabled={!locationType}
                onClick={() => setStep(3)}
                icon={<ArrowRight className="w-5 h-5" />}
                className={!locationType ? 'opacity-50 cursor-not-allowed' : ''}
              >
                Siguiente
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 3: Multi-Select Services */}
        {step === 3 && (
          <motion.div
            key="step3"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            <div className="flex flex-col gap-3">
              {servicesCatalog.map((svc) => {
                const isSelected = selectedServices.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    onClick={() => toggleService(svc.id)}
                    className={`p-4 rounded-[24px] border-2 flex items-center justify-between transition-all text-left ${
                      isSelected
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-sm'
                        : 'bg-white border-slate-100 shadow-sm hover:border-pawsBlue-200'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? 'bg-pawsBlue-500 border-pawsBlue-500 text-white' : 'border-slate-300'}`}>
                        {isSelected && <CheckCircle2 className="w-4 h-4" />}
                      </div>
                      <div className="text-2xl">{svc.icon}</div>
                      <div>
                        <span className="block text-sm font-black text-slate-900">{svc.title}</span>
                        <span className="text-[10px] text-slate-500 font-bold">{svc.desc}</span>
                      </div>
                    </div>
                    <span className={`font-black text-base ${isSelected ? 'text-pawsBlue-600' : 'text-slate-600'}`}>
                      ${svc.price}
                    </span>
                  </button>
                );
              })}
            </div>

            <Card3D className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm">
              <label className="flex items-center gap-3 cursor-pointer font-extrabold text-slate-800 text-xs">
                <input
                  type="checkbox"
                  checked={addMedication}
                  onChange={(e) => setAddMedication(e.target.checked)}
                  className="w-5 h-5 rounded border-slate-300 text-pawsBlue-600 focus:ring-pawsBlue-500"
                />
                <span>Desparasitante Simparica (+$180.00)</span>
              </label>
            </Card3D>

            <div className="mt-2">
              <Button3D
                variant="blue"
                fullWidth
                size="lg"
                disabled={selectedServices.length === 0}
                onClick={() => setStep(4)}
                icon={<ArrowRight className="w-5 h-5" />}
                className={selectedServices.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}
              >
                Elegir Horario
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 4: Scheduling (Envato Style Calendar & Time Slots) */}
        {step === 4 && (
          <motion.div
            key="step4"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            {/* Calendar Days */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-pawsBlue-500" /> Julio 2026
                </h3>
                <div className="flex gap-2">
                  <button className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">&lt;</button>
                  <button className="w-7 h-7 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-50">&gt;</button>
                </div>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {calendarDays.map((d) => (
                  <button
                    key={d.date}
                    onClick={() => setSelectedDate(d.date)}
                    className={`flex flex-col items-center justify-center w-14 h-[72px] rounded-full border-2 transition-all shrink-0 ${
                      selectedDate === d.date
                        ? 'bg-slate-900 border-slate-900 text-white shadow-md'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[10px] font-black uppercase mb-1">{d.day}</span>
                    <span className="text-lg font-black">{d.date}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Time Windows */}
            <div className="flex flex-col gap-3">
              <h3 className="font-black text-sm text-slate-900 uppercase tracking-wide">Ventana de Llegada</h3>
              <div className="grid grid-cols-2 gap-3">
                {timeSlots.map((ts, idx) => {
                  const isSelected = selectedTimeSlot === ts.time;
                  const isFull = ts.status === 'full';
                  return (
                    <button
                      key={idx}
                      disabled={isFull}
                      onClick={() => setSelectedTimeSlot(ts.time)}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                        isFull ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed opacity-60' :
                        isSelected ? 'bg-slate-900 border-slate-900 text-white shadow-md' :
                        'bg-white border-slate-100 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="font-black text-sm">{ts.time}</span>
                      <span className={`text-[9px] font-black uppercase mt-1 ${isFull ? 'text-slate-400' : isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                        {isSelected ? 'SELECCIONADO' : ts.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Assigned Vet & Driver Widget */}
            <div className="flex flex-col gap-3">
              <Card3D className="bg-white border border-slate-100 p-4 rounded-3xl shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img src={currentVet.photoUrl} alt={currentVet.name} className="w-11 h-11 rounded-2xl object-cover border-2 border-pawsBlue-500 shadow-xs" />
                  <div>
                    <span className="text-[9px] font-black text-slate-400 uppercase block">Médico de Preferencia</span>
                    <span className="text-sm font-black text-slate-900 block">{currentVet.name}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVetSelectModal(true)}
                  className="px-3.5 py-1.5 rounded-full border-2 border-pawsBlue-200 text-pawsBlue-700 font-extrabold text-[10px] hover:bg-pawsBlue-50"
                >
                  Cambiar Médico
                </button>
              </Card3D>

              {locationType === 'home' && (
                <Card3D className="bg-amber-50/60 border border-amber-200/60 p-4 rounded-3xl shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src="https://randomuser.me/api/portraits/men/44.jpg" alt="Chofer" className="w-10 h-10 rounded-full object-cover border border-amber-300" />
                    <div>
                      <span className="text-[9px] font-black text-amber-600 uppercase block">Unidad Móvil Sucursal</span>
                      <span className="text-sm font-black text-slate-900 block">Mario López <span className="text-xs text-slate-500 font-bold">(Unidad 1 - JX-1920)</span></span>
                    </div>
                  </div>
                  <Badge3D variant="amber" className="text-[9px]">Verificado</Badge3D>
                </Card3D>
              )}
            </div>

            {/* MODAL SELECCION DE MEDICO PREFERIDO */}
            {showVetSelectModal && (
              <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-md w-full p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">Seleccionar Médico Preferido</h3>
                      <p className="text-xs text-slate-500 font-bold">Elige qué especialista atenderá a tu mascota.</p>
                    </div>
                    <button onClick={() => setShowVetSelectModal(false)} className="text-slate-400 hover:text-slate-600 font-black">✕</button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {availableVets.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => {
                          setSelectedVetId(v.id);
                          setShowVetSelectModal(false);
                        }}
                        className={`p-3.5 rounded-2xl border-2 flex items-center justify-between transition-all text-left ${
                          selectedVetId === v.id
                            ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700 shadow-sm'
                            : 'bg-white border-slate-100 text-slate-700 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img src={v.photoUrl} alt={v.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200" />
                          <div>
                            <span className="block text-sm font-black">{v.name}</span>
                            <span className="text-xs font-bold text-slate-500">{v.role}</span>
                          </div>
                        </div>
                        {selectedVetId === v.id && <ShieldCheck className="w-5 h-5 text-pawsBlue-600" />}
                      </button>
                    ))}
                  </div>

                  <Button3D variant="ghost" fullWidth onClick={() => setShowVetSelectModal(false)}>
                    Cerrar
                  </Button3D>
                </div>
              </div>
            )}

            <div className="mt-2">
              <Button3D
                variant="blue"
                fullWidth
                size="lg"
                onClick={() => setStep(5)}
                icon={<ArrowRight className="w-5 h-5" />}
              >
                Revisar Resumen
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 5: Checkout Summary */}
        {step === 5 && (
          <motion.div
            key="step5"
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-6"
          >
            <Card3D className="bg-white border border-slate-100 p-6 rounded-[32px] shadow-clean-card flex flex-col gap-5">

              {/* Pet Info & Time Recap */}
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <img src={selectedPet?.photoUrl} alt={selectedPet?.name} className="w-12 h-12 rounded-full object-cover border border-slate-200" />
                  <div>
                    <h3 className="font-black text-slate-900 text-base">{selectedPet?.name} <span className="text-slate-400 text-xs">({selectedPet?.age})</span></h3>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge3D variant="slate">{locationType === 'home' ? '🚗 Domicilio' : '🏥 Clínica'}</Badge3D>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl flex items-center justify-between border border-slate-100 mt-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Calendar className="w-4 h-4 text-pawsBlue-500" /> Mié {selectedDate} Julio
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Clock className="w-4 h-4 text-pawsBlue-500" /> {selectedTimeSlot}
                  </div>
                </div>

                {locationType === 'home' && (
                  <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100 text-xs font-bold text-slate-700 flex flex-col gap-2">
                    <div className="flex justify-between items-center text-emerald-800">
                      <span>Llegada Estimada (ETA):</span>
                      <span className="font-black">🚗 {etaMinutesMin} - {etaMinutesMax} min</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-semibold truncate">
                      Ubicación: {userLocation.formatted_address || 'Av. Insurgentes Sur #1204, CDMX'} ({distanceKm.toFixed(1)} km)
                    </div>
                    <div className="border-t border-emerald-200/60 pt-2 mt-1 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-5 h-5 rounded-full object-cover" />
                        <span>Dr. Roberto Silva</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <img src="https://randomuser.me/api/portraits/men/44.jpg" alt="Chofer" className="w-5 h-5 rounded-full object-cover" />
                        <span>Mario López (Unidad 1)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Cost Breakdown */}
              <div className="flex flex-col gap-2.5 text-xs font-bold text-slate-600">
                {selectedServices.map(id => {
                  const s = servicesCatalog.find(x => x.id === id);
                  return (
                    <div key={id} className="flex justify-between items-center">
                      <span className="flex items-center gap-1.5">{s?.icon} {s?.title}</span>
                      <span className="text-slate-900 font-black">${s?.price.toFixed(2)}</span>
                    </div>
                  );
                })}

                {locationType === 'home' && (
                  <div className="flex justify-between items-center text-emerald-600">
                    <span>🚗 Tarifa de Domicilio</span>
                    <span className="font-black">+$150.00</span>
                  </div>
                )}

                {addMedication && (
                  <div className="flex justify-between items-center text-pawsBlue-600">
                    <span>💊 Adicional: Simparica</span>
                    <span className="font-black">+$180.00</span>
                  </div>
                )}

                <div className="border-t border-slate-100 pt-2 mt-1 flex justify-between items-center text-slate-500">
                  <span>Subtotal neto:</span>
                  <span className="font-extrabold text-slate-700">${subtotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between items-center text-slate-500">
                  <span className="flex items-center gap-1">IVA (16%) <span className="text-[9px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded font-black">LIVA Art. 1</span></span>
                  <span className="font-extrabold text-slate-700">${taxAmount.toFixed(2)}</span>
                </div>
              </div>

              {/* Total */}
              <div className="border-t border-slate-200 pt-4 mt-1 flex items-center justify-between">
                <div>
                  <span className="font-black text-slate-900 text-sm block">Total a pagar:</span>
                  <span className="text-[10px] text-slate-400 font-bold block">Impuestos incluidos</span>
                </div>
                <span className="font-black text-pawsBlue-600 text-3xl tracking-tight flex items-center gap-1">
                  <DollarSign className="w-6 h-6 text-pawsBlue-500" />
                  {totalCost.toFixed(2)}
                </span>
              </div>

              {/* Payment Method Selector */}
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                <span className="text-xs font-black text-slate-900 uppercase tracking-wide">Selecciona Método de Pago</span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all text-center ${
                      paymentMethod === 'cash'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <span className="text-xl">💵</span>
                    <span className="text-[10px] font-black leading-tight">Efectivo al recibir</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all text-center ${
                      paymentMethod === 'card'
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <span className="text-xl">💳</span>
                    <span className="text-[10px] font-black leading-tight">Terminal al recibir</span>
                  </button>

                  <button
                    onClick={() => setPaymentMethod('online')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition-all text-center ${
                      paymentMethod === 'online'
                        ? 'bg-amber-50 border-amber-500 text-amber-700 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <span className="text-xl">⚡</span>
                    <span className="text-[10px] font-black leading-tight">Pago en Línea</span>
                  </button>
                </div>
              </div>
            </Card3D>

            <Button3D
              variant="blue"
              fullWidth
              size="lg"
              icon={<Sparkles className="w-5 h-5" />}
              onClick={() => setConfirmed(true)}
            >
              Confirmar Reserva
            </Button3D>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ClientRequestServicePage() {
  return (
    <BranchesProvider>
      <GoogleMapsProvider>
        <Suspense fallback={<div className="p-6 text-center text-slate-500 font-bold">Cargando mapa de Google...</div>}>
          <RequestServiceContent />
        </Suspense>
      </GoogleMapsProvider>
    </BranchesProvider>
  );
}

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
  Compass,
  Building2,
  Car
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
      Math.pow((userLngVal - branchLng) * 111 * Math.cos((branchLat * Math.PI) / 180), 2)
    )
  );

  const etaMinutesMin = Math.round(distanceKm * 4 + 5);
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
    enter: { opacity: 0, x: 20 },
    center: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  if (confirmed) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[75vh] px-4 text-center font-sans">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white p-8 rounded-[36px] border border-slate-100 shadow-paws-card max-w-sm w-full flex flex-col items-center gap-4"
        >
          <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 text-4xl shadow-inner">
            ✓
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">¡Solicitud Confirmada!</h2>
          <p className="text-xs font-bold text-slate-500">
            {locationType === 'home'
              ? `Tu recolección a domicilio ha sido programada. El chofer e itinerario se actualizarán en tiempo real.`
              : `Tu cita presencial en ${branchName} fue agendada con éxito.`}
          </p>

          <div className="bg-slate-50 p-4 rounded-2xl w-full text-left text-xs font-bold text-slate-700 flex flex-col gap-2 border border-slate-100 mt-2">
            <div className="flex justify-between border-b border-slate-200 pb-1.5">
              <span>Paciente:</span>
              <strong className="text-slate-900">{selectedPet?.name}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-1.5">
              <span>Médico Preferido:</span>
              <strong className="text-slate-900">{currentVet.name}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-1.5">
              <span>Fecha:</span>
              <strong className="text-slate-900">Mié {selectedDate} Jul ({selectedTimeSlot})</strong>
            </div>
            <div className="flex justify-between">
              <span>Total a pagar:</span>
              <strong className="text-pawsBlue-600 font-black">${totalCost.toFixed(2)} MXN</strong>
            </div>
          </div>

          <Link href="/client/pets" className="w-full mt-2">
            <Button3D variant="blue" fullWidth size="lg">
              Ir a Mis Mascotas & Carnet
            </Button3D>
          </Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto flex flex-col gap-6 pb-12 font-sans px-2">
      {/* Header Navigation */}
      <div className="flex items-center justify-between">
        {step > 1 ? (
          <button
            onClick={() => setStep(step - 1)}
            className="w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center hover:bg-slate-50 transition-colors shadow-xs"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-10" />
        )}

        <div className="flex flex-col items-center">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Paso {step} de 5</span>
          <h1 className="text-base font-black text-slate-900">
            {step === 1 && 'Selecciona tu Mascota'}
            {step === 2 && 'Modalidad de Atención'}
            {step === 3 && 'Servicios Médicos'}
            {step === 4 && 'Agenda & Médico Preferido'}
            {step === 5 && 'Resumen & Método de Pago'}
          </h1>
        </div>

        <div className="w-10" />
      </div>

      {/* Progress Dots */}
      <div className="flex items-center justify-between px-8 gap-2">
        {[1, 2, 3, 4, 5].map((s) => (
          <div
            key={s}
            className={`h-2 flex-1 rounded-full transition-all duration-300 ${
              s === step ? 'bg-pawsBlue-500 shadow-xs' : s < step ? 'bg-pawsBlue-200' : 'bg-slate-200'
            }`}
          />
        ))}
      </div>

      {/* Form Steps */}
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
                    className={`p-4 rounded-[28px] border-2 flex flex-col items-center text-center gap-3 transition-all ${
                      isSelected
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-btn-paws'
                        : 'bg-white border-slate-100 hover:border-pawsBlue-200 shadow-sm'
                    }`}
                  >
                    <div className="relative">
                      <img
                        src={pet.photoUrl}
                        alt={pet.name}
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-white shadow-sm"
                      />
                      {isSelected && (
                        <div className="absolute -top-1 -right-1 bg-pawsBlue-500 text-white rounded-full p-1 shadow-md">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-black text-sm text-slate-900">{pet.name}</h3>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">{pet.breed}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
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

        {/* STEP 2: Location Mode */}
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
                  <span className="text-[10px] text-slate-500 font-bold mt-1 block leading-tight">Llevar Yo Mismo ($0)</span>
                </div>
              </button>

              <button
                onClick={() => setLocationType('home')}
                className={`p-5 rounded-[28px] border-2 flex flex-col items-center gap-3 text-center transition-all ${
                  locationType === 'home'
                    ? 'bg-amber-50 border-amber-500 shadow-btn-paws'
                    : 'bg-white border-slate-100 hover:border-amber-200 shadow-sm'
                }`}
              >
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm border border-slate-100">
                  🚗
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900">A Domicilio</span>
                  <span className="text-[10px] text-amber-700 font-extrabold mt-1 block leading-tight">Recolección (+$150 MXN)</span>
                </div>
              </button>
            </div>

            {/* OPCION 1: EN CLINICA - SIN MAPAS DE TRANSPORTE NI BUSCADOR */}
            {locationType === 'clinic' && (
              <div className="flex flex-col gap-4 animate-in fade-in duration-200">
                <Card3D className="bg-slate-50 border border-slate-200 p-5 rounded-[28px] flex flex-col gap-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-xs">
                        🏥
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 block">Atención Presencial en Clínica</span>
                        <h4 className="text-sm font-black text-slate-900">{branchName}</h4>
                        <p className="text-xs text-slate-500 font-bold mt-0.5">Av. Insurgentes Sur #1204, CDMX</p>
                      </div>
                    </div>
                    <Badge3D variant="green" className="text-[9px]">$0 Envío</Badge3D>
                  </div>

                  {/* TARJETA PARA CAMBIAR DE OPINION Y PEDIR RECOLECCION A DOMICILIO */}
                  <div className="border-t border-slate-200 pt-3 flex flex-col gap-2.5">
                    <span className="text-xs font-black text-slate-700">¿Prefieres que pasemos por tu mascota a tu casa?</span>
                    <button
                      type="button"
                      onClick={() => setLocationType('home')}
                      className="w-full bg-amber-50 hover:bg-amber-100 border-2 border-amber-300 text-amber-950 font-black text-xs py-3 rounded-2xl flex items-center justify-center gap-2 transition-all shadow-xs"
                    >
                      🚗 Cambiar a Recolección a Domicilio (+ $150.00 MXN)
                    </button>
                  </div>
                </Card3D>
              </div>
            )}

            {/* OPCION 2: A DOMICILIO - DESPLIEGA MAPA GOOGLE MAPS & BUSCADOR DE DIRECCION */}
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
                  <Badge3D variant="green" className="text-[9px]">+$150 MXN</Badge3D>
                </Card3D>

                <BuscadorDireccionMaps
                  label="Confirma tu Ubicación para Recolección (Google Maps)"
                  centroInicial={{ lat: userLatVal, lng: userLngVal }}
                  onChange={(datos) => setUserLocation(datos)}
                  alturaMapa={240}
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
                        : 'bg-white border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-2xl border border-slate-100">
                        {svc.icon}
                      </div>
                      <div>
                        <h4 className="font-black text-sm text-slate-900">{svc.title}</h4>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">{svc.desc}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="font-black text-sm text-slate-900">${svc.price.toFixed(2)}</span>
                      {isSelected && <Badge3D variant="blue" className="text-[8px] mt-1">✓ Agregado</Badge3D>}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-amber-50/70 border border-amber-200 p-4 rounded-3xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">💊</span>
                <div>
                  <h4 className="font-black text-xs text-slate-900">¿Agregar Simparica Trio (Antipulgas)?</h4>
                  <p className="text-[10px] font-bold text-slate-500">Protección por 30 días (+ $180.00 MXN)</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={addMedication}
                onChange={(e) => setAddMedication(e.target.checked)}
                className="w-5 h-5 accent-pawsBlue-500 rounded cursor-pointer"
              />
            </div>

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
                Siguiente
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 4: Scheduling & Doctor Preference */}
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
              <h3 className="font-black text-sm text-slate-900 uppercase tracking-wide">Selecciona el Día</h3>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {calendarDays.map((d, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedDate(d.date)}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl min-w-[64px] border-2 transition-all ${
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
                Siguiente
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
                      <Badge3D variant={locationType === 'home' ? 'amber' : 'green'}>
                        {locationType === 'home' ? '🚗 Recolección a Domicilio' : '🏥 En Consultorio'}
                      </Badge3D>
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

                {locationType === 'home' ? (
                  <div className="flex justify-between items-center text-amber-700 bg-amber-50 p-2 rounded-xl border border-amber-200">
                    <span className="font-bold flex items-center gap-1">🚗 Recolección a Domicilio</span>
                    <span className="font-black">+$150.00 MXN</span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-slate-500">
                    <span>🏥 Atención en Consultorio</span>
                    <span className="font-black text-emerald-600">$0.00 MXN</span>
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
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                      paymentMethod === 'cash'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <span className="text-xl">💵</span>
                    <span className="text-[10px] font-black leading-tight">Efectivo en Entrega</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
                      paymentMethod === 'card'
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700 shadow-sm'
                        : 'bg-white border-slate-100 text-slate-500 hover:border-slate-200'
                    }`}
                  >
                    <span className="text-xl">💳</span>
                    <span className="text-[10px] font-black leading-tight">Tarjeta Física</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center gap-1 transition-all ${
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

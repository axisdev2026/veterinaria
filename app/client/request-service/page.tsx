'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  MapPin,
  CheckCircle2,
  DollarSign,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Dog
} from 'lucide-react';

function RequestServiceContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Step Control
  const [step, setStep] = useState(1);

  // Data State
  const [selectedPetId, setSelectedPetId] = useState<string | null>(searchParams.get('petId'));
  const [locationType, setLocationType] = useState<'home' | 'clinic' | null>(null);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [addMedication, setAddMedication] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  // Mock Pets Data
  const userPets = [
    { id: '1', name: 'Max', breed: 'Golden Retriever', photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400', species: 'dog' },
    { id: '2', name: 'Michi', breed: 'Persa Blanco', photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&q=80&w=400', species: 'cat' },
  ];

  // Services Catalog
  const servicesCatalog = [
    { id: 'grooming', title: 'Baño & Estética Completa', desc: 'Secado, corte de uñas, limpieza de oídos', price: 450.0, icon: '🧼' },
    { id: 'consultation', title: 'Consulta Médica General', desc: 'Revisión física, diagnóstico y receta', price: 500.0, icon: '🩺' },
    { id: 'vaccine', title: 'Vacunación / Desparasitación', desc: 'Aplicación de dosis y firma de carnet', price: 350.0, icon: '💉' },
  ];

  // Auto-advance if petId was provided in URL
  useEffect(() => {
    if (searchParams.get('petId') && step === 1) {
      setStep(2);
    }
  }, [searchParams]);

  // Calculations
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
  const totalCost = servicesTotal + homeServiceFee + medicationCost;

  const selectedPet = userPets.find(p => p.id === selectedPetId);

  // Animations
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
            <h2 className="text-2xl font-black text-slate-900 leading-tight">¡Servicio Confirmado!</h2>
            <p className="text-slate-500 text-sm font-medium mt-2 leading-relaxed">
              El Dr. Roberto Silva atenderá a <strong>{selectedPet?.name}</strong>. Podrás ver su llegada en el mapa GPS.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 w-full text-xs text-slate-700 flex flex-col gap-2 text-left font-bold">
            <div className="flex justify-between items-center">
              <span>Total a pagar:</span>
              <span className="font-black text-pawsBlue-600 text-lg">${totalCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Modalidad:</span>
              <span className="text-emerald-600">{locationType === 'home' ? 'A Domicilio' : 'En Clínica'}</span>
            </div>
          </div>

          <Link href="/client/tracking/1" className="w-full mt-2">
            <Button3D variant="blue" fullWidth size="lg" icon={<Navigation className="w-5 h-5" />}>
              Ver Mapa de Rastreo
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
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {step === 1 && '¿A quién vamos a atender?'}
              {step === 2 && 'Modalidad de Atención'}
              {step === 3 && 'Selecciona los Servicios'}
              {step === 4 && 'Resumen de Pago'}
            </h1>
            <p className="text-slate-500 text-xs font-semibold mt-0.5">
              Paso {step} de 4
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2">
          <div
            className="h-full bg-pawsBlue-500 transition-all duration-300 ease-out"
            style={{ width: `${(step / 4) * 100}%` }}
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

            <Button3D
              variant="outline"
              fullWidth
              icon={<Dog className="w-4 h-4" />}
              className="mt-2"
            >
              + Registrar Nueva Mascota
            </Button3D>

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
                Continuar
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 2: Location (Domicilio vs Clinica) */}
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
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm">
                  🚗
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900">A Domicilio</span>
                  <span className="text-[10px] text-pawsBlue-600 font-bold mt-1 block leading-tight">Rastreo GPS en vivo del médico</span>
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
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-3xl shadow-sm">
                  🏥
                </div>
                <div>
                  <span className="block text-sm font-black text-slate-900">En Clínica</span>
                  <span className="text-[10px] text-slate-500 font-bold mt-1 block leading-tight">Sin costo de traslado extra</span>
                </div>
              </button>
            </div>

            {locationType === 'home' && (
              <Card3D className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm">
                <Input3D
                  label="Dirección de la Visita"
                  icon={<MapPin className="w-5 h-5 text-slate-400" />}
                  defaultValue="Av. Insurgentes Sur #1204, Col. Del Valle"
                />
              </Card3D>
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
                Continuar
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
              <span className="text-xs font-bold text-slate-500">Puedes elegir más de un servicio a la vez:</span>

              {servicesCatalog.map((svc) => {
                const isSelected = selectedServices.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    onClick={() => toggleService(svc.id)}
                    className={`p-4 rounded-[24px] border-2 flex items-center justify-between transition-all text-left ${
                      isSelected
                        ? 'bg-pawsBlue-50 border-pawsBlue-500 shadow-sm'
                        : 'bg-white border-slate-100 shadow-sm'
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
                Revisar Pedido
              </Button3D>
            </div>
          </motion.div>
        )}

        {/* STEP 4: Checkout Summary */}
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
            <Card3D className="bg-white border border-slate-100 p-6 rounded-[32px] shadow-clean-card flex flex-col gap-5">

              {/* Pet Info Recap */}
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <img src={selectedPet?.photoUrl} alt={selectedPet?.name} className="w-12 h-12 rounded-full object-cover border border-slate-200" />
                <div>
                  <h3 className="font-black text-slate-900 text-base">Atención para {selectedPet?.name}</h3>
                  <Badge3D variant="slate" className="mt-1">{locationType === 'home' ? '🚗 A Domicilio' : '🏥 En Consultorio'}</Badge3D>
                </div>
              </div>

              {/* Cost Breakdown */}
              <div className="flex flex-col gap-3 text-xs font-bold text-slate-600">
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
                    <span>💊 Medicamento extra</span>
                    <span className="font-black">+$180.00</span>
                  </div>
                )}
              </div>

              {/* Total */}
              <div className="border-t border-slate-200 pt-4 mt-2 flex items-center justify-between">
                <span className="font-black text-slate-900 text-sm">Total a pagar:</span>
                <span className="font-black text-pawsBlue-600 text-3xl tracking-tight flex items-center gap-1">
                  <DollarSign className="w-6 h-6 text-pawsBlue-500" />
                  {totalCost.toFixed(2)}
                </span>
              </div>

              <div className="bg-emerald-50 p-3 rounded-xl text-[10px] text-emerald-700 font-bold flex items-center gap-2 border border-emerald-100 mt-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Paga directamente al veterinario al terminar (Efectivo / Tarjeta).</span>
              </div>
            </Card3D>

            <Button3D
              variant="blue"
              fullWidth
              size="lg"
              icon={<Sparkles className="w-5 h-5" />}
              onClick={() => setConfirmed(true)}
            >
              Confirmar y Agendar
            </Button3D>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ClientRequestServicePage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-slate-500 font-bold">Cargando...</div>}>
      <RequestServiceContent />
    </Suspense>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  Calendar,
  Clock,
  MapPin,
  Dog,
  CheckCircle2,
  DollarSign,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  ArrowRight
} from 'lucide-react';

export default function ClientRequestServicePage() {
  const [selectedPet, setSelectedPet] = useState('Max');
  const [selectedService, setSelectedService] = useState<'grooming' | 'consultation' | 'vaccine'>('grooming');
  const [locationType, setLocationType] = useState<'home' | 'clinic'>('home');
  const [addMedication, setAddMedication] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  // Price calculations
  const prices = {
    grooming: 450.0,
    consultation: 500.0,
    vaccine: 350.0,
  };

  const homeServiceFee = locationType === 'home' ? 150.0 : 0.0;
  const medicationCost = addMedication ? 180.0 : 0.0;
  const baseCost = prices[selectedService];
  const totalCost = baseCost + homeServiceFee + medicationCost;

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
          <Calendar className="w-7 h-7 text-sky-400" /> Solicitud de Cita / Servicio
        </h1>
        <p className="text-slate-400 text-xs md:text-sm font-medium mt-1">
          Elige si prefieres cita a domicilio o en consultorio y conoce el costo exacto antes de confirmar.
        </p>
      </div>

      {!confirmed ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Wizard */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Step 1: Select Pet */}
            <Card3D depth="md" glass={false} className="bg-slate-800/90 border-slate-700 p-5 flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Dog className="w-5 h-5 text-sky-400" /> 1. Elige tu Mascota
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSelectedPet('Max')}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-all ${
                    selectedPet === 'Max'
                      ? 'bg-sky-500/20 border-sky-400 text-white font-extrabold shadow-3d-blue'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 font-medium'
                  }`}
                >
                  <span className="text-2xl">🐶</span>
                  <div className="text-left">
                    <span className="block text-sm">Max</span>
                    <span className="text-[10px] text-slate-400">Golden Retriever</span>
                  </div>
                </button>

                <button
                  onClick={() => setSelectedPet('Michi')}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-all ${
                    selectedPet === 'Michi'
                      ? 'bg-sky-500/20 border-sky-400 text-white font-extrabold shadow-3d-blue'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 font-medium'
                  }`}
                >
                  <span className="text-2xl">🐱</span>
                  <div className="text-left">
                    <span className="block text-sm">Michi</span>
                    <span className="text-[10px] text-slate-400">Persa Blanco</span>
                  </div>
                </button>
              </div>
            </Card3D>

            {/* Step 2: Location Type */}
            <Card3D depth="md" glass={false} className="bg-slate-800/90 border-slate-700 p-5 flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-400" /> 2. Modalidad del Servicio
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setLocationType('home')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 text-center transition-all ${
                    locationType === 'home'
                      ? 'bg-emerald-500/20 border-emerald-400 text-white font-extrabold shadow-3d-brand'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 font-medium'
                  }`}
                >
                  <span className="text-3xl">🚗</span>
                  <div>
                    <span className="block text-sm font-bold">A Domicilio</span>
                    <span className="text-[10px] text-emerald-400 font-semibold">Con Rastreo GPS en vivo</span>
                  </div>
                </button>

                <button
                  onClick={() => setLocationType('clinic')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 text-center transition-all ${
                    locationType === 'clinic'
                      ? 'bg-emerald-500/20 border-emerald-400 text-white font-extrabold shadow-3d-brand'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300 font-medium'
                  }`}
                >
                  <span className="text-3xl">🏥</span>
                  <div>
                    <span className="block text-sm font-bold">En Consultorio</span>
                    <span className="text-[10px] text-slate-400">Sin costo de traslado</span>
                  </div>
                </button>
              </div>

              {locationType === 'home' && (
                <Input3D label="Dirección de Entrega / Visita" defaultValue="Av. Insurgentes Sur #1204, Col. Del Valle" />
              )}
            </Card3D>

            {/* Step 3: Choose Service */}
            <Card3D depth="md" glass={false} className="bg-slate-800/90 border-slate-700 p-5 flex flex-col gap-4">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" /> 3. Selecciona el Servicio
              </h3>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={() => setSelectedService('grooming')}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'grooming'
                      ? 'bg-amber-500/20 border-amber-400 text-white font-bold'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>🧼</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold">Baño & Estética Completa</span>
                      <span className="text-[11px] text-slate-400">Incluye corte de uñas, secado y aroma</span>
                    </div>
                  </div>
                  <span className="font-black text-amber-400 text-base">${prices.grooming}</span>
                </button>

                <button
                  onClick={() => setSelectedService('consultation')}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'consultation'
                      ? 'bg-amber-500/20 border-amber-400 text-white font-bold'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>🩺</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold">Consulta Médica de Revisión</span>
                      <span className="text-[11px] text-slate-400">Diagnóstico físico y receta médica</span>
                    </div>
                  </div>
                  <span className="font-black text-amber-400 text-base">${prices.consultation}</span>
                </button>

                <button
                  onClick={() => setSelectedService('vaccine')}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'vaccine'
                      ? 'bg-amber-500/20 border-amber-400 text-white font-bold'
                      : 'bg-slate-900/60 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span>💉</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold">Vacunación o Desparasitación</span>
                      <span className="text-[11px] text-slate-400">Aplicación de dosis y sello en carnet</span>
                    </div>
                  </div>
                  <span className="font-black text-amber-400 text-base">${prices.vaccine}</span>
                </button>
              </div>

              {/* Add-on medication option */}
              <div className="bg-slate-900/80 p-3.5 rounded-2xl border border-slate-700 flex items-center justify-between text-xs mt-1">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={addMedication}
                    onChange={(e) => setAddMedication(e.target.checked)}
                    className="w-4 h-4 rounded bg-slate-800 border-slate-600 text-brand-500 focus:ring-0"
                  />
                  <span>Agregar desparasitante interno Simparica (+$180.00)</span>
                </label>
              </div>
            </Card3D>
          </div>

          {/* Right Price Breakdown Card */}
          <div className="flex flex-col gap-4">
            <Card3D depth="lg" glass={false} className="bg-slate-900 border-slate-700 p-6 flex flex-col justify-between gap-6 sticky top-20">
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-black text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-400" /> Desglose Transparente
                </h3>

                <div className="flex flex-col gap-2.5 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span>Mascota:</span>
                    <span className="font-extrabold text-white">{selectedPet}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Servicio Base:</span>
                    <span className="font-bold text-white">${baseCost.toFixed(2)}</span>
                  </div>
                  {locationType === 'home' && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Traslado a Domicilio:</span>
                      <span className="font-bold">+$150.00</span>
                    </div>
                  )}
                  {addMedication && (
                    <div className="flex justify-between text-amber-400">
                      <span>Medicamento adicional:</span>
                      <span className="font-bold">+$180.00</span>
                    </div>
                  )}

                  <div className="border-t border-slate-800 pt-3 mt-1 flex items-center justify-between text-base font-black">
                    <span className="text-white">Costo Total:</span>
                    <span className="text-emerald-400 text-2xl">${totalCost.toFixed(2)}</span>
                  </div>
                </div>

                <div className="bg-emerald-500/10 border border-emerald-500/30 p-3.5 rounded-2xl text-[11px] text-emerald-300 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>Sin cargos ocultos. El veterinario lleva terminal bancaria o puedes pagar en efectivo.</span>
                </div>
              </div>

              <Button3D
                variant="brand"
                fullWidth
                size="lg"
                icon={<CheckCircle2 className="w-5 h-5" />}
                onClick={() => setConfirmed(true)}
              >
                Confirmar Cita por ${totalCost.toFixed(2)}
              </Button3D>
            </Card3D>
          </div>
        </div>
      ) : (
        /* Confirmation State */
        <Card3D depth="lg" glass={false} className="bg-slate-800/90 border-brand-500/40 p-8 flex flex-col items-center text-center gap-6 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center shadow-3d-brand animate-bounce">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-white">¡Cita Confirmada con Éxito!</h2>
            <p className="text-slate-300 text-xs md:text-sm font-medium mt-2 leading-relaxed">
              Hemos asignado al Dr. Roberto Silva para tu mascota <strong>{selectedPet}</strong>. Podrás ver por dónde viene el vehículo veterinario en el mapa en tiempo real.
            </p>
          </div>

          <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-700 w-full text-xs text-slate-300 flex flex-col gap-1.5 text-left">
            <div className="flex justify-between">
              <span className="font-bold">Total a pagar:</span>
              <span className="font-extrabold text-emerald-400 text-sm">${totalCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold">Modalidad:</span>
              <span className="font-semibold">{locationType === 'home' ? 'Visita a Domicilio' : 'En Consultorio'}</span>
            </div>
          </div>

          <Link href="/client/tracking/1" className="w-full">
            <Button3D variant="blue" fullWidth size="lg" icon={<ArrowRight className="w-5 h-5" />}>
              Ver Rastreo GPS en Tiempo Real
            </Button3D>
          </Link>
        </Card3D>
      )}
    </div>
  );
}

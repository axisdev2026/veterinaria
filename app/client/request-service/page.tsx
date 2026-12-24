'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  Calendar,
  MapPin,
  Dog,
  CheckCircle2,
  DollarSign,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  Zap,
  Navigation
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
        <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Calendar className="w-7 h-7 text-rappi-500" /> Solicitud de Servicio Express
        </h1>
        <p className="text-slate-500 text-xs md:text-sm font-medium mt-1">
          Elige si deseas atención a domicilio o en clínica y ve el precio total antes de pedir.
        </p>
      </div>

      {!confirmed ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Selection Area */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* 1. Select Pet */}
            <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-4 rounded-[28px] shadow-clean-card">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Dog className="w-5 h-5 text-rappi-500" /> 1. Elige a tu Mascota
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSelectedPet('Max')}
                  className={`p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                    selectedPet === 'Max'
                      ? 'bg-rappi-50 border-rappi-500 text-slate-900 font-extrabold shadow-rappi-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 font-bold'
                  }`}
                >
                  <span className="text-3xl">🐶</span>
                  <div className="text-left">
                    <span className="block text-sm">Max</span>
                    <span className="text-[11px] text-slate-400 font-medium">Golden Retriever</span>
                  </div>
                </button>

                <button
                  onClick={() => setSelectedPet('Michi')}
                  className={`p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                    selectedPet === 'Michi'
                      ? 'bg-rappi-50 border-rappi-500 text-slate-900 font-extrabold shadow-rappi-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 font-bold'
                  }`}
                >
                  <span className="text-3xl">🐱</span>
                  <div className="text-left">
                    <span className="block text-sm">Michi</span>
                    <span className="text-[11px] text-slate-400 font-medium">Persa Blanco</span>
                  </div>
                </button>
              </div>
            </Card3D>

            {/* 2. Modalidad (Domicilio vs Consultorio) */}
            <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-4 rounded-[28px] shadow-clean-card">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-vetGreen-600" /> 2. ¿Dónde deseas la atención?
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setLocationType('home')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 text-center transition-all ${
                    locationType === 'home'
                      ? 'bg-emerald-50 border-emerald-500 text-slate-900 font-extrabold shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 font-bold'
                  }`}
                >
                  <span className="text-3xl">🚗</span>
                  <div>
                    <span className="block text-sm font-black text-slate-900">Visita a Domicilio</span>
                    <span className="text-[11px] text-emerald-600 font-bold">Rastreo GPS en tiempo real</span>
                  </div>
                </button>

                <button
                  onClick={() => setLocationType('clinic')}
                  className={`p-4 rounded-2xl border flex flex-col items-center gap-2 text-center transition-all ${
                    locationType === 'clinic'
                      ? 'bg-emerald-50 border-emerald-500 text-slate-900 font-extrabold shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 font-bold'
                  }`}
                >
                  <span className="text-3xl">🏥</span>
                  <div>
                    <span className="block text-sm font-black text-slate-900">En Consultorio</span>
                    <span className="text-[11px] text-slate-400 font-semibold">Sin costo de traslado</span>
                  </div>
                </button>
              </div>

              {locationType === 'home' && (
                <Input3D label="Dirección de la Visita" defaultValue="Av. Insurgentes Sur #1204, Col. Del Valle" />
              )}
            </Card3D>

            {/* 3. Selecciona Servicio */}
            <Card3D className="bg-white border border-slate-100 p-6 flex flex-col gap-4 rounded-[28px] shadow-clean-card">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" /> 3. Selecciona el Servicio
              </h3>

              <div className="flex flex-col gap-3">
                <button
                  onClick={() => setSelectedService('grooming')}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'grooming'
                      ? 'bg-rappi-50 border-rappi-500 text-slate-900 font-black shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🧼</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold text-slate-900">Baño & Estética Completa</span>
                      <span className="text-[11px] text-slate-500 font-medium">Incluye corte de uñas, secado y aroma</span>
                    </div>
                  </div>
                  <span className="font-black text-rappi-500 text-lg">${prices.grooming}</span>
                </button>

                <button
                  onClick={() => setSelectedService('consultation')}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'consultation'
                      ? 'bg-rappi-50 border-rappi-500 text-slate-900 font-black shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🩺</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold text-slate-900">Consulta Médica General</span>
                      <span className="text-[11px] text-slate-500 font-medium">Revisión física, diagnóstico y receta</span>
                    </div>
                  </div>
                  <span className="font-black text-rappi-500 text-lg">${prices.consultation}</span>
                </button>

                <button
                  onClick={() => setSelectedService('vaccine')}
                  className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    selectedService === 'vaccine'
                      ? 'bg-rappi-50 border-rappi-500 text-slate-900 font-black shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">💉</span>
                    <div className="text-left">
                      <span className="block text-sm font-extrabold text-slate-900">Vacunación / Desparasitación</span>
                      <span className="text-[11px] text-slate-500 font-medium">Aplicación de dosis y firma de carnet</span>
                    </div>
                  </div>
                  <span className="font-black text-rappi-500 text-lg">${prices.vaccine}</span>
                </button>
              </div>

              {/* Optional Add-on */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between text-xs mt-1">
                <label className="flex items-center gap-3 cursor-pointer font-extrabold text-slate-800">
                  <input
                    type="checkbox"
                    checked={addMedication}
                    onChange={(e) => setAddMedication(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-rappi-500 focus:ring-rappi-500"
                  />
                  <span>Agregar desparasitante interno Simparica (+$180.00)</span>
                </label>
              </div>
            </Card3D>
          </div>

          {/* Rappi Style Transparent Checkout Summary */}
          <div className="flex flex-col gap-4">
            <Card3D className="bg-white border border-slate-100 p-6 flex flex-col justify-between gap-6 shadow-clean-card rounded-[28px] sticky top-20">
              <div className="flex flex-col gap-4">
                <h3 className="text-lg font-black text-slate-900 border-b pb-3 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-rappi-500" /> Resumen del Pedido
                </h3>

                <div className="flex flex-col gap-3 text-xs font-bold text-slate-600">
                  <div className="flex justify-between">
                    <span>Mascota:</span>
                    <span className="font-extrabold text-slate-900">{selectedPet}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Servicio Base:</span>
                    <span className="font-extrabold text-slate-900">${baseCost.toFixed(2)}</span>
                  </div>
                  {locationType === 'home' && (
                    <div className="flex justify-between text-emerald-600">
                      <span>Tarifa de Domicilio:</span>
                      <span className="font-extrabold">+$150.00</span>
                    </div>
                  )}
                  {addMedication && (
                    <div className="flex justify-between text-rappi-500">
                      <span>Medicamento extra:</span>
                      <span className="font-extrabold">+$180.00</span>
                    </div>
                  )}

                  <div className="border-t border-slate-100 pt-3 mt-1 flex items-center justify-between text-base font-black text-slate-900">
                    <span>Total Transparente:</span>
                    <span className="text-rappi-500 text-2xl">${totalCost.toFixed(2)}</span>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-2xl text-[11px] text-emerald-800 font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Sin sorpresas. Paga al veterinario al llegar en efectivo o tarjeta.</span>
                </div>
              </div>

              <Button3D
                variant="rappi"
                fullWidth
                size="lg"
                icon={<CheckCircle2 className="w-5 h-5" />}
                onClick={() => setConfirmed(true)}
              >
                Pedir Servicio (${totalCost.toFixed(2)})
              </Button3D>
            </Card3D>
          </div>
        </div>
      ) : (
        /* Order Confirmed Rappi Screen */
        <Card3D className="bg-white border-2 border-rappi-500/30 p-8 flex flex-col items-center text-center gap-6 max-w-xl mx-auto rounded-[32px] shadow-rappi-md">
          <div className="w-16 h-16 rounded-full bg-rappi-50 border-2 border-rappi-500 text-rappi-500 flex items-center justify-center shadow-rappi-sm animate-bounce">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-black text-slate-900">¡Pedido Confirmado estilo Rappi!</h2>
            <p className="text-slate-500 text-xs md:text-sm font-medium mt-2 leading-relaxed">
              Hemos notificado al Dr. Roberto Silva. Podrás seguir la ruta exacta del vehículo veterinario hacia tu domicilio en el mapa GPS.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 w-full text-xs text-slate-700 flex flex-col gap-1.5 text-left font-bold">
            <div className="flex justify-between">
              <span>Costo Total:</span>
              <span className="font-black text-rappi-500 text-base">${totalCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Mascota atendida:</span>
              <span>{selectedPet}</span>
            </div>
          </div>

          <Link href="/client/tracking/1" className="w-full">
            <Button3D variant="rappi" fullWidth size="lg" icon={<Navigation className="w-5 h-5" />}>
              Ver Rastreo GPS en Vivo
            </Button3D>
          </Link>
        </Card3D>
      )}
    </div>
  );
}

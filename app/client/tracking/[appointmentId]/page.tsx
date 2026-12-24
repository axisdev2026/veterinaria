'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Card3D } from '@/components/ui/Card3D';
import { X, CheckCircle2, Phone, MessageCircle, MapPin, User, Car, Building2, Stethoscope, Clock, ShieldCheck } from 'lucide-react';

export default function ClientUberTrackingPage() {
  const [progress, setProgress] = useState(30);

  // Modalidad: 'clinic' (En Clínica) o 'home' (A Domicilio)
  const [appointmentType, setAppointmentType] = useState<'clinic' | 'home'>('clinic');
  const [hasCheckedIn, setHasCheckedIn] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => (prev < 80 ? prev + 5 : 80));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleCheckIn = () => {
    setHasCheckedIn(true);
  };

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans">

      {/* Selector de Modalidad Demo (En Clínica vs A Domicilio) */}
      <div className="absolute top-4 left-4 z-40 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl shadow-md border border-slate-200 flex gap-1">
        <button
          onClick={() => setAppointmentType('clinic')}
          className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${
            appointmentType === 'clinic' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🏥 En Clínica
        </button>
        <button
          onClick={() => setAppointmentType('home')}
          className={`px-3 py-1 rounded-xl text-xs font-black transition-all ${
            appointmentType === 'home' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          🚗 A Domicilio
        </button>
      </div>

      {/* VISTA EN CLINICA CON BOTON CHECK-IN DE LLEGADA */}
      {appointmentType === 'clinic' ? (
        <div className="relative w-full h-full flex flex-col items-center justify-between p-6 bg-gradient-to-b from-slate-100 via-white to-slate-100 overflow-y-auto pt-20 pb-10">

          <div className="w-full max-w-md flex flex-col items-center text-center gap-5">
            <div className="w-20 h-20 rounded-3xl bg-pawsBlue-500 text-white flex items-center justify-center shadow-2xl border-4 border-white animate-bounce">
              <Building2 className="w-10 h-10" />
            </div>

            <div>
              <Badge3D variant="blue" className="mb-2">Cita Presencial en Clínica</Badge3D>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-tight">
                Sucursal Centro
              </h1>
              <p className="text-xs font-bold text-slate-500 mt-1">
                Av. Insurgentes Sur #1204, Del Valle, CDMX
              </p>
            </div>

            {/* Tarjeta de Confirmación de Llegada */}
            <Card3D className="w-full bg-white border border-slate-200 p-6 rounded-[32px] shadow-clean-card flex flex-col gap-4 text-left">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <img src="https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&q=80&w=400" alt="Max" className="w-12 h-12 rounded-2xl object-cover border-2 border-pawsBlue-500" />
                <div>
                  <h3 className="text-lg font-black text-slate-900">Max <span className="text-xs text-slate-400 font-bold">(Golden Retriever)</span></h3>
                  <p className="text-xs font-bold text-slate-500">Consulta Médica General & Vacuna</p>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs font-bold text-slate-700">
                <div className="flex items-center gap-2">
                  <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                  <span>Médico: <strong className="text-slate-900">Dr. Roberto Silva</strong></span>
                </div>
                <Badge3D variant="green" className="text-[9px]">Confirmado</Badge3D>
              </div>

              {/* ESTADO CHECK-IN */}
              {!hasCheckedIn ? (
                <div className="flex flex-col gap-3 pt-2">
                  <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Presiona el botón cuando estés afuera o al entrar a la recepción.</span>
                  </div>

                  <Button3D
                    variant="brand"
                    fullWidth
                    size="lg"
                    icon={<MapPin className="w-5 h-5" />}
                    onClick={handleCheckIn}
                  >
                    📍 ¡Ya llegué a la Clínica! (Check-In)
                  </Button3D>
                </div>
              ) : (
                <div className="bg-emerald-50 border-2 border-emerald-300 p-4 rounded-2xl flex flex-col gap-2 text-center animate-in zoom-in duration-200">
                  <div className="flex items-center justify-center gap-2 text-emerald-800 font-black text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" /> ¡Notificación enviada a Recepción!
                  </div>
                  <p className="text-xs font-extrabold text-emerald-700">
                    El Dr. Roberto Silva ya recibió el aviso de que estás en la sala de espera. Saldrá en unos momentos por Max.
                  </p>
                </div>
              )}
            </Card3D>

            <Link href="/client/pets">
              <Button3D variant="ghost">Volver a Mis Mascotas</Button3D>
            </Link>
          </div>

        </div>
      ) : (
        /* VISTA A DOMICILIO CON RASTREO MAPA UBER */
        <>
          {/* 1. GOOGLE MAPS BACKGROUND */}
          <div className="absolute inset-0 z-0 bg-[#e5e3df]">
            <div
              className="absolute inset-0 opacity-60 mix-blend-multiply"
              style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200")', backgroundSize: 'cover', backgroundPosition: 'center' }}
            />
            <div className="absolute bottom-64 left-4 z-10 flex items-center gap-1 opacity-70">
              <span className="font-bold text-sm text-slate-800">Google</span>
            </div>
            <div className="absolute top-[35%] left-[20%] right-[20%] h-1.5 bg-slate-400 rounded-full" style={{ transform: 'rotate(15deg)' }}>
               <div
                 className="h-full bg-rappi-500 rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(255,68,31,0.5)]"
                 style={{ width: `${progress}%` }}
               />
            </div>
            <div
              className="absolute z-10 transition-all duration-700 ease-out"
              style={{ top: `calc(35% + ${progress * 0.25}px)`, left: `calc(20% + ${progress}%)`, transform: 'translate(-50%, -50%)' }}
            >
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/40 blur-sm rounded-full" />
              <div className="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center text-xl border-[3px] border-white shadow-xl">
                🚗
              </div>
            </div>
            <div className="absolute top-[45%] left-[80%] transform -translate-x-1/2 -translate-y-1/2 z-0">
               <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white border-2 border-white shadow-lg">
                 <MapPin className="w-4 h-4" />
               </div>
            </div>
          </div>

          {/* 2. TOP UI LAYER */}
          <div className="absolute top-0 left-0 right-0 z-20 p-5 flex flex-col gap-6">
            <div className="flex justify-between items-center pt-8">
              <Link href="/client/pets">
                <button className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-slate-100 text-slate-800 hover:scale-105 transition-transform">
                  <X className="w-6 h-6" />
                </button>
              </Link>
              <button className="px-5 py-3 bg-white rounded-full shadow-lg border border-slate-100 font-bold text-sm text-slate-800 hover:scale-105 transition-transform">
                Ayuda
              </button>
            </div>

            <div className="flex flex-col gap-1 drop-shadow-[0_2px_4px_rgba(255,255,255,0.8)]">
              <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">¡En camino!</h1>
              <span className="text-slate-800 font-extrabold mt-1 text-sm">Llega en</span>
              <div className="flex items-baseline gap-2 text-slate-900">
                <span className="text-7xl font-black tracking-tighter leading-none -ml-1">15</span>
                <span className="text-2xl font-black">min</span>
              </div>
            </div>
          </div>

          {/* 3. BOTTOM SHEET */}
          <div className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-[36px] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] pb-8 pt-6 px-6 flex flex-col gap-5 max-h-[50vh] overflow-y-auto">
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Vet" className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-200" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1"><User className="w-3 h-3" /> Médico Veterinario</span>
                    <h3 className="text-sm font-black text-slate-900">Dr. Roberto Silva</h3>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <img src="https://randomuser.me/api/portraits/men/44.jpg" alt="Driver" className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-200" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-rappi-500 uppercase flex items-center gap-1"><Car className="w-3 h-3" /> Unidad Asignada</span>
                    <h3 className="text-sm font-black text-slate-900">Mario López (Chofer)</h3>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
}

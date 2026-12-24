'use client';

import React, { useState } from 'react';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import {
  Navigation,
  MapPin,
  Clock,
  Phone,
  Dog,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  Sparkles
} from 'lucide-react';

export default function AdminTrackingPage() {
  const [routeProgress, setRouteProgress] = useState(65); // percentage
  const [currentStatus, setCurrentStatus] = useState<'in_transit' | 'arrived' | 'returning'>('in_transit');

  return (
    <div className="flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Navigation className="w-8 h-8 text-sky-600 animate-pulse" /> Monitoreo GPS en Vivo
          </h1>
          <p className="text-slate-500 font-medium text-sm mt-1">
            Rastreo en tiempo real para visitas a domicilio y traslado de mascotas.
          </p>
        </div>

        <Badge3D variant="blue" className="px-4 py-2 text-xs" icon={<Sparkles className="w-4 h-4" />}>
          Supabase Realtime GPS / ON
        </Badge3D>
      </div>

      {/* Main Grid: Map Simulation & Driver Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: 3D Map View Container */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <Card3D depth="lg" glass={false} className="bg-slate-900 text-white p-0 overflow-hidden relative min-h-[480px] flex flex-col justify-between">
            {/* Map Top Bar */}
            <div className="p-4 bg-slate-950/80 backdrop-blur-md z-10 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-extrabold text-sm text-white">Unidad Móvil #1 — Dr. Roberto Silva</span>
              </div>
              <Badge3D variant="emerald">En Movimiento (34 km/h)</Badge3D>
            </div>

            {/* Simulated Interactive Map View */}
            <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] bg-slate-900 flex items-center justify-center">
              {/* Route Line Simulation */}
              <div className="absolute w-[80%] h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-gradient-to-r from-brand-500 via-sky-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${routeProgress}%` }}
                />
              </div>

              {/* Start Pin: Clinic */}
              <div className="absolute left-[10%] flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-2xl bg-brand-500 text-white flex items-center justify-center font-bold shadow-3d-brand">
                  🏥
                </div>
                <span className="text-[10px] font-extrabold text-slate-300 bg-slate-900/90 px-2 py-0.5 rounded-lg border border-slate-700">
                  Consultorio
                </span>
              </div>

              {/* Moving Vehicle Pin */}
              <div
                className="absolute flex flex-col items-center gap-1 transition-all duration-500 z-20"
                style={{ left: `${Math.min(routeProgress, 85)}%`, transform: 'translateX(-50%)' }}
              >
                <div className="w-12 h-12 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold shadow-3d-blue animate-bounce">
                  🚗
                </div>
                <span className="text-[10px] font-black text-sky-300 bg-slate-950 px-2 py-0.5 rounded-lg border border-sky-500/50">
                  Veterinario en Ruta
                </span>
              </div>

              {/* Destination Pin: Client */}
              <div className="absolute right-[10%] flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-3d-amber">
                  🏡
                </div>
                <span className="text-[10px] font-extrabold text-slate-300 bg-slate-900/90 px-2 py-0.5 rounded-lg border border-slate-700">
                  Domicilio Cliente
                </span>
              </div>
            </div>

            {/* Map Bottom Status overlay */}
            <div className="p-4 bg-slate-950/90 backdrop-blur-md z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-800">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-sky-400" />
                <div>
                  <span className="text-xs text-slate-400 font-bold block">Tiempo Estimado de Llegada (ETA)</span>
                  <span className="text-base font-black text-white">8 minutos restantes (2.4 km)</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRouteProgress(Math.min(routeProgress + 15, 100))}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-bold text-slate-200 hover:bg-slate-700 border border-slate-700"
                >
                  Simular Avance GPS
                </button>
              </div>
            </div>
          </Card3D>
        </div>

        {/* Right Col: Appointment & Notification Details */}
        <div className="flex flex-col gap-5">
          <Card3D depth="md" glass={false} className="bg-white p-6 flex flex-col gap-5">
            <h3 className="text-lg font-black text-slate-900 border-b pb-3 flex items-center gap-2">
              <Dog className="w-5 h-5 text-brand-600" /> Detalle de la Cita Activa
            </h3>

            <div className="flex flex-col gap-2.5 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="font-bold">Mascota:</span>
                <span className="font-extrabold text-slate-900">Max (Golden Retriever)</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Dueño:</span>
                <span className="font-extrabold text-slate-900">Carlos Mendoza</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Teléfono:</span>
                <span className="font-extrabold text-brand-600">+52 55 1234 5678</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="font-bold">Dirección:</span>
                <span className="font-semibold text-right max-w-[180px]">Av. Insurgentes Sur #1204</span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="font-bold">Servicio:</span>
                <span className="font-extrabold text-slate-900">Baño de Estética + Vacuna</span>
              </div>
            </div>

            {/* Notification Trigger to Client */}
            <div className="bg-sky-50 p-4 rounded-2xl border border-sky-200 text-xs flex flex-col gap-2">
              <span className="font-extrabold text-sky-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-sky-600" /> Notificación Automática al Cliente
              </span>
              <p className="text-slate-600 font-medium">
                Al actualizar el estado, se le notifica por WhatsApp al cliente para que vea la posición de su mascota o la llegada del veterinario.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button3D
                variant="brand"
                fullWidth
                size="md"
                onClick={() => {
                  setCurrentStatus('arrived');
                  setRouteProgress(100);
                }}
              >
                Notificar: ¡Llegué al Domicilio!
              </Button3D>
              <Button3D
                variant="blue"
                fullWidth
                size="md"
                onClick={() => {
                  setCurrentStatus('returning');
                  setRouteProgress(20);
                }}
              >
                Notificar: Mascota Lista / En Camino de Regreso
              </Button3D>
            </div>
          </Card3D>
        </div>
      </div>
    </div>
  );
}

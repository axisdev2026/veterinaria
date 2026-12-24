'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Badge3D } from '@/components/ui/Badge3D';
import { Button3D } from '@/components/ui/Button3D';
import {
  Map,
  Navigation,
  MapPin,
  Car,
  User,
  Clock,
  Phone,
  MessageCircle,
  AlertCircle,
  UserCheck,
  ShieldCheck,
  ChevronDown
} from 'lucide-react';

export default function AdminFleetTrackingPage() {
  const [progressUnit1, setProgressUnit1] = useState(30);

  // Choferes dados de alta en el sistema para esta sucursal con foto oficial sincronizada
  const registeredDrivers = [
    { id: 'd1', name: 'Mario López', unit: 'Unidad 1', plates: 'JX-1920', vehicle: 'Nissan March 2024', photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg', status: 'En ruta' },
    { id: 'd2', name: 'Pedro Gutiérrez', unit: 'Unidad 2', plates: 'MY-4422', vehicle: 'Chevrolet Aveo 2023', photoUrl: 'https://randomuser.me/api/portraits/men/22.jpg', status: 'En base' },
    { id: 'd3', name: 'Carlos Ruiz', unit: 'Unidad 3', plates: 'HZ-9910', vehicle: 'Renault Kangoo 2025', photoUrl: 'https://randomuser.me/api/portraits/men/33.jpg', status: 'En base' },
  ];

  // Estado del Chofer Asignado a la Ruta Activa (Max)
  const [assignedDriverId, setAssignedDriverId] = useState('d1');
  const [showDriverAssignModal, setShowDriverAssignModal] = useState(false);

  const currentDriver = registeredDrivers.find(d => d.id === assignedDriverId) || registeredDrivers[0];

  useEffect(() => {
    // Simular el avance del vehículo asignado
    const timer = setInterval(() => {
      setProgressUnit1((prev) => (prev < 80 ? prev + 5 : 80));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-[calc(100vh)] lg:h-screen bg-[#E2E8F0] overflow-hidden font-sans flex flex-col lg:flex-row">

      {/* 1. SIDEBAR (Rutas y Asignación Manual de Choferes) */}
      <div className="w-full lg:w-[420px] bg-white border-r border-slate-200 shadow-xl z-20 flex flex-col h-1/2 lg:h-full overflow-y-auto">

        {/* Header */}
        <div className="p-5 border-b border-slate-100 bg-white sticky top-0 z-10 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-pawsBlue-600">
              <Map className="w-6 h-6" />
              <h1 className="text-xl font-black text-slate-900 tracking-tight">Despacho de Flotilla</h1>
            </div>
            <Badge3D variant="green" className="text-[9px]">Fotos Sincronizadas</Badge3D>
          </div>
          <p className="text-xs font-bold text-slate-500">Gestión y control de choferes dados de alta en la sucursal.</p>
        </div>

        {/* Active Route Cards */}
        <div className="p-4 flex flex-col gap-4">

          {/* RUTA 1: Cita a Domicilio Activa */}
          <div className="bg-white border-2 border-pawsBlue-500 rounded-3xl p-4 shadow-btn-paws flex flex-col gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-16 h-16 bg-pawsBlue-500/10 rounded-bl-full -z-10" />

            {/* Status Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <Badge3D variant="blue" className="animate-pulse">
                🚗 Ruta en Progreso
              </Badge3D>
              <span className="text-[10px] font-black text-slate-400">ETA: 15 MIN</span>
            </div>

            {/* Chofer Asignado (Con Foto Sincronizada) */}
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-pawsBlue-600" /> Chofer Asignado por Gerencia
                </span>
                <button
                  onClick={() => setShowDriverAssignModal(true)}
                  className="text-[10px] font-black text-pawsBlue-600 hover:text-pawsBlue-700 underline flex items-center gap-0.5"
                >
                  Reasignar <ChevronDown className="w-3 h-3" />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={currentDriver.photoUrl}
                    alt={currentDriver.name}
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-pawsBlue-500 shadow-sm"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-900">{currentDriver.name}</span>
                    <span className="text-[10px] font-bold text-slate-500">{currentDriver.vehicle} • {currentDriver.unit}</span>
                  </div>
                </div>
                <Badge3D variant="amber" className="text-[10px] font-mono">{currentDriver.plates}</Badge3D>
              </div>
            </div>

            {/* Personal Médico (Con Foto Sincronizada) */}
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2.5">
                <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Dr. Roberto Silva" className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-xs" />
                <div className="flex flex-col">
                  <span className="text-[9px] font-black uppercase text-slate-400">Médico a bordo</span>
                  <span className="text-xs font-black text-slate-900">Dr. Roberto Silva</span>
                </div>
              </div>
            </div>

            {/* Informacion de la Cita */}
            <div className="bg-white p-3 rounded-2xl border border-slate-100 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-500" />
                <span className="text-xs font-bold text-slate-700">Av. Insurgentes Sur #1204</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-500">Paciente: <strong className="text-slate-900">Max (Golden)</strong></span>
                <span className="text-[10px] font-bold text-slate-500">Servicio: Baño & Vacuna</span>
              </div>
            </div>

            {/* Botones de Comunicación */}
            <div className="flex gap-2">
              <button className="flex-1 bg-white border-2 border-slate-200 text-slate-600 font-black text-xs py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50">
                <MessageCircle className="w-4 h-4" /> Base
              </button>
              <button className="flex-1 bg-emerald-50 border-2 border-emerald-100 text-emerald-600 font-black text-xs py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-emerald-100">
                <Phone className="w-4 h-4" /> Llamar Chofer
              </button>
            </div>
          </div>

          {/* LISTA DE CHOFERES REGISTRADOS EN BASE CON FOTO */}
          <div className="flex flex-col gap-2 mt-2">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide">Choferes Registrados en Sucursal</h3>

            {registeredDrivers.map((driver) => (
              <div key={driver.id} className="p-3 bg-white border border-slate-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <img src={driver.photoUrl} alt={driver.name} className="w-9 h-9 rounded-xl object-cover border border-slate-200" />
                  <div>
                    <span className="block text-xs font-black text-slate-900">{driver.name}</span>
                    <span className="text-[10px] text-slate-500 font-bold">{driver.vehicle} ({driver.plates})</span>
                  </div>
                </div>
                <Badge3D variant={driver.id === assignedDriverId ? 'amber' : 'green'} className="text-[9px]">
                  {driver.id === assignedDriverId ? 'En Ruta' : 'En Base'}
                </Badge3D>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* 2. MAPA INTERACTIVO */}
      <div className="relative flex-1 bg-[#e5e3df] z-0 h-1/2 lg:h-full">
        <div
          className="absolute inset-0 opacity-60 mix-blend-multiply"
          style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200")', backgroundSize: 'cover', backgroundPosition: 'center' }}
        />

        {/* CLINICA (Base) */}
        <div className="absolute top-[35%] left-[18%] transform -translate-x-1/2 -translate-y-1/2 z-0 flex flex-col items-center">
           <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center text-white border-2 border-white shadow-lg font-bold text-2xl">
             🏥
           </div>
           <span className="mt-1 bg-white px-2 py-0.5 rounded shadow text-[10px] font-black text-slate-800">BASE</span>
        </div>

        {/* RUTA UNIDAD */}
        <div className="absolute top-[35%] left-[20%] right-[20%] h-1.5 bg-slate-400 rounded-full" style={{ transform: 'rotate(15deg)' }}>
           <div
             className="h-full bg-rappi-500 rounded-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(255,68,31,0.5)]"
             style={{ width: `${progressUnit1}%` }}
           />
        </div>

        {/* VEHÍCULO EN MOVIMIENTO */}
        <div
          className="absolute z-20 transition-all duration-700 ease-out"
          style={{ top: `calc(35% + ${progressUnit1 * 0.25}px)`, left: `calc(20% + ${progressUnit1}%)`, transform: 'translate(-50%, -50%)' }}
        >
          <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-3 bg-black/40 blur-sm rounded-full" />
          <div className="w-14 h-14 bg-pawsBlue-600 rounded-full flex items-center justify-center text-2xl border-[3px] border-white shadow-xl relative">
            🚗
            <div className="absolute -top-2 -right-2 bg-amber-400 text-amber-900 text-[9px] font-black px-1.5 py-0.5 rounded-md border border-white">
              {currentDriver.unit}
            </div>
          </div>
        </div>

        {/* DESTINO CITAS */}
        <div className="absolute top-[45%] left-[80%] transform -translate-x-1/2 -translate-y-1/2 z-0 flex flex-col items-center">
           <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white border-2 border-white shadow-lg">
             <MapPin className="w-4 h-4" />
           </div>
           <span className="mt-1 bg-white px-2 py-0.5 rounded shadow text-[10px] font-black text-slate-800">Cita: Max</span>
        </div>
      </div>

      {/* MODAL PARA REASIGNAR CHOFER CUALIFICADO CON FOTOS */}
      {showDriverAssignModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-md w-full p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Seleccionar Chofer Oficial</h3>
                <p className="text-xs text-slate-500 font-bold">Asignación manual para la cita de Max.</p>
              </div>
              <button onClick={() => setShowDriverAssignModal(false)} className="text-slate-400 hover:text-slate-600 font-black text-sm">✕</button>
            </div>

            <div className="flex flex-col gap-3">
              {registeredDrivers.map((driver) => (
                <button
                  key={driver.id}
                  onClick={() => {
                    setAssignedDriverId(driver.id);
                    setShowDriverAssignModal(false);
                  }}
                  className={`p-4 rounded-2xl border-2 flex items-center justify-between transition-all text-left ${
                    assignedDriverId === driver.id
                      ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700 shadow-sm'
                      : 'bg-white border-slate-100 text-slate-700 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img src={driver.photoUrl} alt={driver.name} className="w-10 h-10 rounded-xl object-cover border border-slate-200 shadow-sm" />
                    <div>
                      <span className="block text-sm font-black">{driver.name}</span>
                      <span className="text-xs font-bold text-slate-500">{driver.vehicle} ({driver.plates})</span>
                    </div>
                  </div>
                  {assignedDriverId === driver.id && <ShieldCheck className="w-5 h-5 text-pawsBlue-600" />}
                </button>
              ))}
            </div>

            <Button3D variant="ghost" fullWidth onClick={() => setShowDriverAssignModal(false)}>
              Cerrar
            </Button3D>
          </div>
        </div>
      )}

    </div>
  );
}

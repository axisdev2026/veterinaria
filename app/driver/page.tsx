'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { BranchesProvider, useBranches } from '@/lib/BranchesContext';
import { AppointmentsProvider, useAppointments, AppointmentStatus } from '@/lib/AppointmentsContext';
import MapaBase from '@/components/mapa/MapaBase';
import { Marker, Polyline } from '@react-google-maps/api';
import {
  Car,
  Navigation,
  MapPin,
  Phone,
  CheckCircle2,
  Clock,
  User,
  ShieldCheck,
  Building2,
  ArrowRight,
  BellRing,
  AlertCircle
} from 'lucide-react';

function DriverAppContent() {
  const { activeBranch } = useBranches();
  const { appointments, updateStatus, updateDriverLocation } = useAppointments();

  // Seleccionar chofer activo (Mario López por defecto)
  const [selectedDriverId, setSelectedDriverId] = useState('d1');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Lista de choferes registrados
  const drivers = [
    { id: 'd1', name: 'Mario López', unit: 'Unidad 1', plates: 'JX-1920', vehicle: 'Nissan March 2024', photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg' },
    { id: 'd2', name: 'Pedro Gutiérrez', unit: 'Unidad 2', plates: 'MY-4422', vehicle: 'Chevrolet Aveo 2023', photoUrl: 'https://randomuser.me/api/portraits/men/22.jpg' },
  ];

  const currentDriver = drivers.find(d => d.id === selectedDriverId) || drivers[0];

  // Buscar citas asignadas a este chofer
  const myAppointments = appointments.filter(
    a => a.assignedDriverId === currentDriver.id || a.status !== 'completed'
  );

  const activeApp = myAppointments[0] || appointments[0];

  // Coordenadas GPS del chofer en tiempo real (Simuladas en movimiento)
  const driverLat = 19.3920;
  const driverLng = -99.1720;

  // Destino domicilio del cliente
  const clientLat = 19.4020;
  const clientLng = -99.1650;

  // Ruta real OSRM sobre calles de la ciudad
  const [osrmRoutePoints, setOsrmRoutePoints] = useState<{ lat: number; lng: number }[]>([]);

  useEffect(() => {
    let active = true;
    fetch(
      `https://router.project-osrm.org/route/v1/driving/${driverLng},${driverLat};${clientLng},${clientLat}?overview=full&geometries=geojson`
    )
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        const coords = data?.routes?.[0]?.geometry?.coordinates || [];
        if (active && coords.length > 1) {
          setOsrmRoutePoints(coords.map(([lng, lat]: [number, number]) => ({ lat, lng })));
        }
      })
      .catch(() => {
        if (active) {
          setOsrmRoutePoints([
            { lat: driverLat, lng: driverLng },
            { lat: clientLat, lng: clientLng }
          ]);
        }
      });

    return () => { active = false; };
  }, [driverLat, driverLng, clientLat, clientLng]);

  const handleAdvanceStatus = (newStatus: AppointmentStatus, label: string) => {
    if (!activeApp) return;
    updateStatus(activeApp.id, newStatus);
    setToastMessage(`⚡ Estado actualizado: "${label}". Sincronizado con el cliente y recepción.`);
    setTimeout(() => setToastMessage(null), 5000);
  };

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans flex flex-col">

      {/* TOAST ALERTA DE ACCION */}
      {toastMessage && (
        <div className="absolute top-4 right-4 z-[100] bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border-2 border-emerald-400 flex items-center gap-3 animate-in slide-in-from-top duration-300 max-w-md">
          <BellRing className="w-5 h-5 text-emerald-400 shrink-0 animate-bounce" />
          <span className="text-xs font-black">{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER: PERFIL DEL REPARTIDOR / CHOFER */}
      <div className="bg-slate-900 text-white p-4 z-20 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <img src={currentDriver.photoUrl} alt={currentDriver.name} className="w-10 h-10 rounded-2xl object-cover border-2 border-amber-400 shadow-sm" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-white">{currentDriver.name}</span>
              <Badge3D variant="amber" className="text-[9px] px-1.5 py-0">{currentDriver.unit}</Badge3D>
            </div>
            <span className="text-[10px] text-slate-400 font-bold block">{currentDriver.vehicle} • {currentDriver.plates}</span>
          </div>
        </div>

        {/* Switch Chofer Demo */}
        <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700">
          <button
            onClick={() => setSelectedDriverId('d1')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
              selectedDriverId === 'd1' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            Mario
          </button>
          <button
            onClick={() => setSelectedDriverId('d2')}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all ${
              selectedDriverId === 'd2' ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            Pedro
          </button>
        </div>
      </div>

      {/* MAPA GOOGLE MAPS NAVEGACION TURN-BY-TURN (ESTILO UBER / RAPPI DRIVER) */}
      <div className="relative flex-1 z-0">
        <MapaBase
          centro={{ lat: (driverLat + clientLat) / 2, lng: (driverLng + clientLng) / 2 }}
          zoom={14}
          className="w-full h-full rounded-none"
          style={{ borderRadius: 0, height: '100%' }}
        >
          {/* BASE CLINICA */}
          <Marker position={{ lat: activeBranch.lat, lng: activeBranch.lng }} title={`Base ${activeBranch.name}`} />

          {/* DOMICILIO DEL CLIENTE */}
          <Marker position={{ lat: clientLat, lng: clientLng }} title="Domicilio del Cliente" />

          {/* VEHICULO EN VIVO */}
          <Marker position={{ lat: driverLat, lng: driverLng }} title={`${currentDriver.name} (${currentDriver.unit})`} />

          {/* RUTA OSRM REAL SOBRE CALLES */}
          {osrmRoutePoints.length > 1 && (
            <Polyline
              path={osrmRoutePoints}
              options={{
                strokeColor: '#FF6D00',
                strokeWeight: 6,
                strokeOpacity: 0.9
              }}
            />
          )}
        </MapaBase>
      </div>

      {/* BOTTOM SHEET DE CONTROL PARA EL CHOFER */}
      {activeApp && (
        <div className="bg-white rounded-t-[32px] border-t border-slate-200 shadow-2xl p-5 z-20 flex flex-col gap-4 max-h-[55vh] overflow-y-auto">

          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-3">
              <img src={activeApp.petPhoto} alt={activeApp.petName} className="w-12 h-12 rounded-2xl object-cover border-2 border-amber-400" />
              <div>
                <h3 className="text-base font-black text-slate-900">{activeApp.petName} <span className="text-xs text-slate-500 font-bold">({activeApp.breed})</span></h3>
                <p className="text-xs font-bold text-slate-500">{activeApp.service}</p>
              </div>
            </div>

            <Badge3D variant={
              activeApp.status === 'in_transit' ? 'amber' :
              activeApp.status === 'picked_up' ? 'blue' :
              activeApp.status === 'arrived_at_clinic' ? 'green' : 'slate'
            } className="text-[10px]">
              {activeApp.status === 'driver_assigned' ? 'Asignado' :
               activeApp.status === 'in_transit' ? 'En Ruta a Casa' :
               activeApp.status === 'arrived_at_home' ? 'Afuera del Domicilio' :
               activeApp.status === 'picked_up' ? 'Mascota Recogida' :
               activeApp.status === 'arrived_at_clinic' ? 'En Recepción' : activeApp.status}
            </Badge3D>
          </div>

          {/* Datos del Cliente y Dirección */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex flex-col gap-2 text-xs font-bold text-slate-700">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5 text-pawsBlue-600" /> Dueño: <strong className="text-slate-900">{activeApp.ownerName}</strong></span>
              <a href={`tel:${activeApp.ownerPhone}`} className="text-pawsBlue-600 hover:underline flex items-center gap-1 font-extrabold">
                <Phone className="w-3.5 h-3.5" /> Llamar
              </a>
            </div>
            <div className="flex items-center gap-1.5 border-t border-slate-200 pt-2 text-slate-900">
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">{activeApp.ownerAddress}</span>
            </div>
          </div>

          {/* BOTONES DE AVANCE DE ESTADO PASO A PASO PARA EL CHOFER */}
          <div className="flex flex-col gap-2.5 pt-1">
            {activeApp.status === 'driver_assigned' && (
              <Button3D
                variant="amber"
                fullWidth
                size="lg"
                icon={<Car className="w-5 h-5" />}
                onClick={() => handleAdvanceStatus('in_transit', 'En camino a domicilio')}
              >
                🚗 Iniciar Ruta de Recolección
              </Button3D>
            )}

            {activeApp.status === 'in_transit' && (
              <Button3D
                variant="brand"
                fullWidth
                size="lg"
                icon={<MapPin className="w-5 h-5" />}
                onClick={() => handleAdvanceStatus('arrived_at_home', 'Afuera del domicilio')}
              >
                📍 ¡Llegué al Domicilio del Cliente!
              </Button3D>
            )}

            {activeApp.status === 'arrived_at_home' && (
              <Button3D
                variant="blue"
                fullWidth
                size="lg"
                icon={<CheckCircle2 className="w-5 h-5" />}
                onClick={() => handleAdvanceStatus('picked_up', 'Mascota recogida en traslado')}
              >
                🐾 Mascota Recogida (En Traslado a Clínica)
              </Button3D>
            )}

            {activeApp.status === 'picked_up' && (
              <Button3D
                variant="green"
                fullWidth
                size="lg"
                icon={<Building2 className="w-5 h-5" />}
                onClick={() => handleAdvanceStatus('arrived_at_clinic', 'Entregado en recepción de clínica')}
              >
                🏥 Entregado en Clínica (Llegó a Recepción)
              </Button3D>
            )}

            {activeApp.status === 'arrived_at_clinic' && (
              <div className="bg-emerald-50 border-2 border-emerald-300 p-3.5 rounded-2xl text-center text-xs font-black text-emerald-800 flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Mascota entregada en recepción. El médico fue notificado.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}

export default function DriverAppPage() {
  return (
    <AppointmentsProvider>
      <BranchesProvider>
        <GoogleMapsProvider>
          <DriverAppContent />
        </GoogleMapsProvider>
      </BranchesProvider>
    </AppointmentsProvider>
  );
}

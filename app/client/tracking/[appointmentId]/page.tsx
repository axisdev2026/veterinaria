'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { BranchesProvider, useBranches } from '@/lib/BranchesContext';
import { AppointmentsProvider, useAppointments } from '@/lib/AppointmentsContext';
import MapaBase from '@/components/mapa/MapaBase';
import { Marker, Polyline } from '@react-google-maps/api';
import {
  X,
  CheckCircle2,
  Phone,
  MessageCircle,
  MapPin,
  User,
  Car,
  Building2,
  Clock,
  ShieldCheck,
  Navigation,
  Stethoscope,
  Sparkles
} from 'lucide-react';

function ClientTrackingContent() {
  const { activeBranch } = useBranches();
  const { appointments, updateStatus, switchAppointmentModality, getAppointmentById } = useAppointments();

  // Obtener cita activa (Max o la primera cita)
  const activeApp = appointments[0];

  // Coordenadas del Domicilio del Cliente (Destino)
  const clientLat = 19.4020;
  const clientLng = -99.1650;

  // Coordenadas del Chofer o Sucursal Base
  const driverLat = activeApp.driverLat || 19.3920;
  const driverLng = activeApp.driverLng || -99.1720;

  // Puntos de la ruta real OSRM (calles reales de la ciudad)
  const [osrmRoutePoints, setOsrmRoutePoints] = useState<{ lat: number; lng: number }[]>([]);

  const hasDriver = !!activeApp.assignedDriverId;
  const isMoving = activeApp.status === 'in_transit' || activeApp.status === 'picked_up';

  // Cálculo de distancia en KM y ETA dinámico real
  const distanceKm = Math.sqrt(
    Math.pow((driverLat - clientLat) * 111.32, 2) +
    Math.pow((driverLng - clientLng) * 111.32 * Math.cos((clientLat * Math.PI) / 180), 2)
  );

  const etaMinutesMin = Math.round(distanceKm * 4 + 4);
  const etaMinutesMax = etaMinutesMin + 5;

  // Trazo de ruta sobre calles reales (OSRM API de Boxee)
  useEffect(() => {
    if (!hasDriver) {
      setOsrmRoutePoints([]);
      return;
    }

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
  }, [hasDriver, driverLat, driverLng, clientLat, clientLng]);

  const handleCheckIn = () => {
    updateStatus(activeApp.id, 'arrived_at_clinic');
  };

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans">

      {/* VISTA EN CLINICA PRESENCIAL */}
      {activeApp.type === 'clinic' ? (
        <div className="relative w-full h-full flex flex-col items-center justify-between p-6 bg-gradient-to-b from-slate-100 via-white to-slate-100 overflow-y-auto pt-16 pb-10">
          <div className="w-full max-w-md flex flex-col items-center text-center gap-5">
            <div className="w-20 h-20 rounded-3xl bg-pawsBlue-500 text-white flex items-center justify-center shadow-2xl border-4 border-white animate-bounce">
              <Building2 className="w-10 h-10" />
            </div>

            <div>
              <Badge3D variant="blue" className="mb-2">Cita Presencial en Clínica</Badge3D>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {activeBranch.name}
              </h1>
              <p className="text-xs font-bold text-slate-500 mt-1">
                {activeBranch.address}
              </p>
            </div>

            {/* Tarjeta de Confirmación de Llegada */}
            <Card3D className="w-full bg-white border border-slate-200 p-6 rounded-[32px] shadow-clean-card flex flex-col gap-4 text-left">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                <img src={activeApp.petPhoto} alt={activeApp.petName} className="w-12 h-12 rounded-2xl object-cover border-2 border-pawsBlue-500" />
                <div>
                  <h3 className="text-lg font-black text-slate-900">{activeApp.petName} <span className="text-xs text-slate-400 font-bold">({activeApp.breed})</span></h3>
                  <p className="text-xs font-bold text-slate-500">{activeApp.service}</p>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs font-bold text-slate-700">
                <div className="flex items-center gap-2">
                  <img src={activeApp.assignedVetPhoto} alt="Vet" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
                  <span>Médico: <strong className="text-slate-900">{activeApp.assignedVet}</strong></span>
                </div>
                <Badge3D variant="green" className="text-[9px]">Confirmado</Badge3D>
              </div>

              {/* ESTADO CHECK-IN EN TIEMPO REAL */}
              {activeApp.status !== 'arrived_at_clinic' && activeApp.status !== 'in_consultation' ? (
                <div className="flex flex-col gap-3 pt-2">
                  <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 text-xs font-bold text-amber-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Presiona el botón cuando estés en recepción para avisar al médico.</span>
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
                    El {activeApp.assignedVet} recibió el aviso de que estás en sala de espera. Saldrá en unos momentos por {activeApp.petName}.
                  </p>
                </div>
              )}

              {/* OPCCIÓN DE CAMBIAR DE EN CLÍNICA A RECOLECCIÓN A DOMICILIO */}
              <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-2xl flex flex-col gap-2 border-t mt-1">
                <span className="text-xs font-black text-amber-900">¿Prefieres que pasemos por {activeApp.petName} a tu casa?</span>
                <button
                  type="button"
                  onClick={() => switchAppointmentModality(activeApp.id, 'home_visit')}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs py-2.5 rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
                >
                  🚗 Cambiar a Recolección a Domicilio (+ $150 MXN)
                </button>
              </div>
            </Card3D>

            <Link href="/client/pets">
              <Button3D variant="ghost">Volver a Mis Mascotas</Button3D>
            </Link>
          </div>
        </div>
      ) : (
        /* VISTA A DOMICILIO CON SINCRONIZACION DE CHOFER Y ESTADO EN VIVO */
        <>
          {/* 1. MAPA INTERACTIVO GOOGLE MAPS SILVER UBER */}
          <div className="absolute inset-0 z-0">
            <MapaBase
              centro={{ lat: isMoving ? (driverLat + clientLat) / 2 : activeBranch.lat, lng: isMoving ? (driverLng + clientLng) / 2 : activeBranch.lng }}
              zoom={14}
              className="w-full h-full rounded-none"
              style={{ borderRadius: 0, height: '100%' }}
            >
              {/* MARCADOR BASE CLINICA */}
              <Marker position={{ lat: activeBranch.lat, lng: activeBranch.lng }} title={`Base ${activeBranch.name}`} />

              {/* MARCADOR DOMICILIO CLIENTE */}
              <Marker position={{ lat: clientLat, lng: clientLng }} title="Tu Domicilio" />

              {/* MARCADOR VEHICULO CHOFER (SI YA ESTA ASIGNADO) */}
              {hasDriver && (
                <Marker position={{ lat: driverLat, lng: driverLng }} title={activeApp.assignedDriverName || 'Chofer'} />
              )}

              {/* RUTA OSRM REAL SOBRE CALLES (BOXEE) */}
              {hasDriver && osrmRoutePoints.length > 1 && (
                <Polyline path={osrmRoutePoints} options={{ strokeColor: '#10B981', strokeWeight: 6, strokeOpacity: 0.9 }} />
              )}
            </MapaBase>
          </div>

          {/* 2. TOP UI LAYER (HEADER Y CABECERA DE ESTADO) */}
          <div className="absolute top-0 left-0 right-0 z-20 p-5 flex flex-col gap-6 pt-16">
            <div className="flex justify-between items-center">
              <Link href="/client/pets">
                <button className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg border border-slate-100 text-slate-800 hover:scale-105 transition-transform">
                  <X className="w-6 h-6" />
                </button>
              </Link>
              <button className="px-5 py-3 bg-white rounded-full shadow-lg border border-slate-100 font-bold text-sm text-slate-800 hover:scale-105 transition-transform">
                Ayuda
              </button>
            </div>

            {/* ESTADOS DINÁMICOS SEGÚN EL AVANCE REAL DEL CHOFER */}
            <div className="flex flex-col gap-2 drop-shadow-[0_2px_4px_rgba(255,255,255,0.9)] max-w-md">
              {activeApp.status === 'pending_assignment' && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-amber-300 shadow-xl flex flex-col gap-2">
                  <Badge3D variant="amber" className="w-fit flex items-center gap-1.5 animate-pulse">
                    <Clock className="w-3.5 h-3.5" /> ⏳ En Espera de Asignación
                  </Badge3D>
                  <h1 className="text-2xl font-black text-slate-900">Asignando Unidad Móvil</h1>
                  <p className="text-xs font-bold text-slate-600 leading-snug">
                    Tu cita a domicilio está confirmada. La sucursal <strong>{activeBranch.name}</strong> está asignando un chofer disponible en la base.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchAppointmentModality(activeApp.id, 'clinic')}
                    className="mt-1 bg-white hover:bg-slate-100 text-slate-900 border border-slate-300 font-black text-xs py-2 rounded-xl shadow-xs transition-all flex items-center justify-center gap-1"
                  >
                    🏥 Cambiar a Llevar Yo Mismo a Sucursal (- $150 MXN)
                  </button>
                </div>
              )}

              {activeApp.status === 'driver_assigned' && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-pawsBlue-400 shadow-xl flex flex-col gap-2 animate-in fade-in duration-200">
                  <Badge3D variant="blue" className="w-fit flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 🚗 Chofer Asignado
                  </Badge3D>
                  <h1 className="text-2xl font-black text-slate-900">{activeApp.assignedDriverName} ({activeApp.assignedDriverUnit})</h1>
                  <p className="text-xs font-bold text-slate-600">
                    El repartidor prepara el vehículo en la base de la clínica para salir hacia tu domicilio.
                  </p>
                </div>
              )}

              {(activeApp.status === 'in_transit' || activeApp.status === 'arrived_at_home') && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-emerald-400 shadow-xl flex flex-col gap-2 animate-in fade-in duration-200">
                  <Badge3D variant="green" className="w-fit flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5" /> {activeApp.status === 'arrived_at_home' ? '📍 ¡Afuera de tu Casa!' : '🚗 Repartidor en Camino'}
                  </Badge3D>
                  <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none">
                    {activeApp.status === 'arrived_at_home' ? '¡Llegó a tu Casa!' : `Llega en ~${etaMinutesMin} - ${etaMinutesMax} min`}
                  </h1>
                  <p className="text-xs font-bold text-slate-600 mt-0.5">
                    {activeApp.assignedDriverName} se encuentra a <strong>{distanceKm.toFixed(1)} km</strong> de tu domicilio.
                  </p>
                </div>
              )}

              {activeApp.status === 'picked_up' && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-purple-400 shadow-xl flex flex-col gap-2 animate-in fade-in duration-200">
                  <Badge3D variant="purple" className="w-fit flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> 🐾 Mascota Recogida
                  </Badge3D>
                  <h1 className="text-2xl font-black text-slate-900">En Traslado a Clínica</h1>
                  <p className="text-xs font-bold text-slate-600">
                    {activeApp.petName} viaja seguro con {activeApp.assignedDriverName} hacia la sucursal {activeBranch.name}.
                  </p>
                </div>
              )}

              {activeApp.status === 'arrived_at_clinic' && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-emerald-400 shadow-xl flex flex-col gap-2 animate-in fade-in duration-200">
                  <Badge3D variant="green" className="w-fit flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" /> 🏥 Entregado en Clínica
                  </Badge3D>
                  <h1 className="text-2xl font-black text-slate-900">Mascota en Recepción</h1>
                  <p className="text-xs font-bold text-slate-600">
                    {activeApp.petName} ingresó a recepción. El {activeApp.assignedVet} fue notificado para iniciar consulta.
                  </p>
                </div>
              )}

              {activeApp.status === 'in_consultation' && (
                <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-emerald-500 shadow-xl flex flex-col gap-2 animate-in zoom-in duration-200">
                  <Badge3D variant="green" className="w-fit flex items-center gap-1.5 animate-pulse">
                    <Stethoscope className="w-3.5 h-3.5" /> 🩺 En Atención Médica
                  </Badge3D>
                  <h1 className="text-2xl font-black text-slate-900">En Consulta con {activeApp.assignedVet}</h1>
                  <p className="text-xs font-bold text-slate-600">
                    El médico atiende a {activeApp.petName}. Al terminar, la receta e historial quedarán grabados en su carnet.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 3. BOTTOM SHEET DE INFORMACIÓN DEL CHOFER Y MEDICO */}
          <div className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-[36px] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] pb-8 pt-6 px-6 flex flex-col gap-5 max-h-[50vh] overflow-y-auto">

            {/* Tracker Bar */}
            <div className="relative flex justify-between items-start pt-2 px-2">
              <div className="absolute top-5 left-10 right-10 h-1 bg-slate-100 -z-10" />

              <div className="flex flex-col items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border-2 border-white">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-black text-slate-900">Confirmado</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className={`w-11 h-11 rounded-full text-white flex items-center justify-center shadow-md border-2 border-white ${
                  hasDriver ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                }`}>
                  <span className="text-lg">{hasDriver ? '🚗' : '⏳'}</span>
                </div>
                <span className={`text-[11px] font-black ${hasDriver ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {hasDriver ? 'Asignado' : 'Asignando'}
                </span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 border-white text-white ${
                  activeApp.status === 'in_consultation' || activeApp.status === 'completed' ? 'bg-emerald-500' : 'bg-slate-100 text-slate-400'
                }`}>
                  <span className="text-lg">🩺</span>
                </div>
                <span className="text-[11px] font-bold text-slate-600">Atención</span>
              </div>
            </div>

            <div className="h-px bg-slate-100 w-full" />

            {/* Detalles del Chofer y Médico */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <img src={activeApp.assignedVetPhoto} alt="Vet" className="w-11 h-11 rounded-full object-cover shadow-sm border border-slate-200" />
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1">
                      <User className="w-3 h-3" /> Médico A Cargo
                    </span>
                    <h3 className="text-sm font-black text-slate-900">{activeApp.assignedVet}</h3>
                  </div>
                </div>
              </div>

              {hasDriver ? (
                <div className="flex items-center justify-between bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200 shadow-sm">
                  <div className="flex items-center gap-3">
                    <img src={activeApp.assignedDriverPhoto} alt="Driver" className="w-11 h-11 rounded-full object-cover shadow-sm border border-emerald-300" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-emerald-800 uppercase flex items-center gap-1">
                        <Car className="w-3 h-3" /> Chofer Asignado ({activeApp.assignedDriverUnit})
                      </span>
                      <h3 className="text-sm font-black text-slate-900">{activeApp.assignedDriverName}</h3>
                      <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                        {activeApp.assignedDriverPlates}
                      </span>
                    </div>
                  </div>

                  {activeApp.assignedDriverPhone && (
                    <a href={`tel:${activeApp.assignedDriverPhone}`} className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md hover:bg-emerald-700">
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center flex flex-col gap-1">
                  <span className="text-xs font-black text-slate-700">Unidad Móvil en Asignación</span>
                  <span className="text-[10px] text-slate-500 font-bold">
                    El chofer se mostrará aquí en cuanto sea asignado en la sucursal.
                  </span>
                </div>
              )}
            </div>

          </div>
        </>
      )}

    </div>
  );
}

export default function ClientUberTrackingPage() {
  return (
    <AppointmentsProvider>
      <BranchesProvider>
        <GoogleMapsProvider>
          <ClientTrackingContent />
        </GoogleMapsProvider>
      </BranchesProvider>
    </AppointmentsProvider>
  );
}

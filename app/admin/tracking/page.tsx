'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Badge3D } from '@/components/ui/Badge3D';
import { Button3D } from '@/components/ui/Button3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { BranchesProvider, useBranches } from '@/lib/BranchesContext';
import { AppointmentsProvider, useAppointments } from '@/lib/AppointmentsContext';
import MapaBase from '@/components/mapa/MapaBase';
import { Marker, Polyline } from '@react-google-maps/api';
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
  ChevronDown,
  AlertTriangle,
  Zap,
  CheckCircle2,
  BellRing
} from 'lucide-react';

function AdminFleetTrackingContent() {
  const { activeBranch } = useBranches();
  const baseLat = activeBranch.lat;
  const baseLng = activeBranch.lng;
  const baseName = activeBranch.name;

  const [progressUnit1, setProgressUnit1] = useState(30);
  const [driverAlertToast, setDriverAlertToast] = useState<string | null>(null);

  // Coordenadas del Punto de Recolección (Cliente Max)
  const targetLat = 19.4020;
  const targetLng = -99.1650;

  // Choferes dados de alta en el sistema para esta sucursal con coordenadas GPS en vivo
  const [registeredDrivers] = useState([
    {
      id: 'd1',
      name: 'Mario López',
      unit: 'Unidad 1',
      plates: 'JX-1920',
      vehicle: 'Nissan March 2024',
      photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg',
      status: 'En ruta',
      lat: 19.3920,
      lng: -99.1720,
    },
    {
      id: 'd2',
      name: 'Pedro Gutiérrez',
      unit: 'Unidad 2',
      plates: 'MY-4422',
      vehicle: 'Chevrolet Aveo 2023',
      photoUrl: 'https://randomuser.me/api/portraits/men/22.jpg',
      status: 'En base',
      lat: 19.3824,
      lng: -99.1762,
    },
    {
      id: 'd3',
      name: 'Carlos Ruiz',
      unit: 'Unidad 3',
      plates: 'HZ-9910',
      vehicle: 'Renault Kangoo 2025',
      photoUrl: 'https://randomuser.me/api/portraits/men/33.jpg',
      status: 'En ruta',
      lat: 19.4750,
      lng: -99.2300, // A 8.5 km (Supera regla de 3km)
    },
  ]);

  // Estado del Chofer Asignado a la Ruta Activa (Max)
  const [assignedDriverId, setAssignedDriverId] = useState('d1');
  const [showDriverAssignModal, setShowDriverAssignModal] = useState(false);
  const [assignErrorMsg, setAssignErrorMsg] = useState<string | null>(null);

  // Puntos de la ruta real OSRM (calles reales de la ciudad)
  const [osrmRoutePoints, setOsrmRoutePoints] = useState<{ lat: number; lng: number }[]>([]);

  const currentDriver = registeredDrivers.find(d => d.id === assignedDriverId) || registeredDrivers[0];

  // Cálculo de distancia en KM (Fórmula Haversine / Boxee hypot)
  const getDriverDistanceKm = (dLat: number, dLng: number) => {
    const dy = (dLat - targetLat) * 111.32;
    const dx = (dLng - targetLng) * 111.32 * Math.cos((targetLat * Math.PI) / 180);
    return Math.sqrt(dx * dx + dy * dy);
  };

  // Trazo de ruta sobre calles reales (OSRM API de Boxee)
  useEffect(() => {
    let active = true;
    const startLat = currentDriver.lat;
    const startLng = currentDriver.lng;

    fetch(
      `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${targetLng},${targetLat}?overview=full&geometries=geojson`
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
          // Fallback direct path
          setOsrmRoutePoints([
            { lat: startLat, lng: startLng },
            { lat: targetLat, lng: targetLng }
          ]);
        }
      });

    return () => { active = false; };
  }, [currentDriver.id, currentDriver.lat, currentDriver.lng]);

  const { assignDriver } = useAppointments();

  // Manejo de la regla de proximidad de 3 KM al seleccionar chofer
  const handleSelectDriver = (driver: typeof registeredDrivers[0]) => {
    const distanceKm = getDriverDistanceKm(driver.lat, driver.lng);

    // REGLA BOXEE DE 3 KM MAXIMO EN RUTA
    if (driver.status === 'En ruta' && distanceKm > 3.0) {
      setAssignErrorMsg(
        `⚠️ Chofer bloqueado: ${driver.name} está en ruta a ${distanceKm.toFixed(1)} km. Supera el límite de 3.0 km máximo para recolecciones simultáneas.`
      );
      return;
    }

    setAssignErrorMsg(null);
    setAssignedDriverId(driver.id);
    setShowDriverAssignModal(false);

    // Sincronizar asignación en vivo en AppointmentsContext
    assignDriver('1', {
      id: driver.id,
      name: driver.name,
      unit: driver.unit,
      plates: driver.plates,
      photoUrl: driver.photoUrl,
      phone: '+52 55 1234 5678',
      lat: driver.lat,
      lng: driver.lng
    });

    // Enviar alerta al chofer en tiempo real
    if (driver.status === 'En ruta') {
      setDriverAlertToast(
        `⚡ Notificación enviada a ${driver.name} (${driver.unit}): "Nueva recolección agregada a tu ruta a ${distanceKm.toFixed(1)} km"`
      );
      setTimeout(() => setDriverAlertToast(null), 6000);
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh)] lg:h-screen bg-[#E2E8F0] overflow-hidden font-sans flex flex-col lg:flex-row">

        {/* NOTIFICACION EN VIVO AL CHOFER (TOAST ALERT) */}
        {driverAlertToast && (
          <div className="absolute top-4 right-4 z-[100] bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border-2 border-amber-400 flex items-center gap-3 animate-in slide-in-from-top duration-300 max-w-md">
            <BellRing className="w-6 h-6 text-amber-400 animate-bounce shrink-0" />
            <span className="text-xs font-black">{driverAlertToast}</span>
          </div>
        )}

        {/* 1. SIDEBAR (Rutas y Asignación Manual con Regla de 3 KM) */}
        <div className="w-full lg:w-[420px] bg-white border-r border-slate-200/50 shadow-xl z-20 flex flex-col h-1/2 lg:h-full overflow-y-auto">

          {/* Header */}
          <div className="p-5 border-b border-slate-100 bg-white sticky top-0 z-10 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-pawsBlue-600">
                <Map className="w-6 h-6" />
                <h1 className="text-xl font-black text-slate-900 tracking-tight">Despacho de Flotilla</h1>
              </div>
              <Badge3D variant="green" className="text-[9px]">Regla 3 KM Activa</Badge3D>
            </div>
            <p className="text-xs font-bold text-slate-500">
              Control de recolecciones con enrutamiento OSRM y límites de distancia en ruta.
            </p>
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

              {/* Chofer Asignado (Con Control de Reasignación & Proximidad) */}
              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-pawsBlue-600" /> Chofer Asignado
                  </span>
                  <button
                    onClick={() => { setAssignErrorMsg(null); setShowDriverAssignModal(true); }}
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

            {/* LISTA DE CHOFERES REGISTRADOS CON DISTANCIA Y REGLA DE 3KM */}
            <div className="flex flex-col gap-2 mt-2">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wide">Choferes Registrados en Sucursal</h3>

              {registeredDrivers.map((driver) => {
                const distanceKm = getDriverDistanceKm(driver.lat, driver.lng);
                const isBlocked = driver.status === 'En ruta' && distanceKm > 3.0;

                return (
                  <div key={driver.id} className="p-3 bg-white border border-slate-200 rounded-2xl flex items-center justify-between shadow-sm">
                    <div className="flex items-center gap-3">
                      <img src={driver.photoUrl} alt={driver.name} className="w-9 h-9 rounded-xl object-cover border border-slate-200" />
                      <div>
                        <span className="block text-xs font-black text-slate-900">{driver.name}</span>
                        <span className="text-[10px] text-slate-500 font-bold">{driver.vehicle} ({driver.plates})</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge3D variant={driver.id === assignedDriverId ? 'amber' : isBlocked ? 'slate' : 'green'} className="text-[9px]">
                        {driver.id === assignedDriverId ? 'En Ruta' : isBlocked ? '⚠️ > 3 km' : driver.status}
                      </Badge3D>
                      {driver.status === 'En ruta' && (
                        <span className={`text-[9px] font-mono font-bold ${isBlocked ? 'text-rose-600 font-black' : 'text-emerald-700'}`}>
                          {distanceKm.toFixed(1)} km
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        </div>

        {/* 2. MAPA GOOGLE MAPS CON ESTILO SILVER UBER & RUTA OSRM SOBRE CALLES REALES */}
        <div className="relative flex-1 z-0 h-1/2 lg:h-full">
          <MapaBase
            centro={{ lat: 19.390, lng: -99.170 }}
            zoom={14}
            className="w-full h-full rounded-none"
            style={{ borderRadius: 0, height: '100%' }}
          >
            {/* MARCADOR BASE CLINICA (Sincronizado con Sucursal Activa Persistente) */}
            <Marker
              position={{ lat: baseLat, lng: baseLng }}
              title={`Base ${baseName}`}
            />

            {/* MARCADOR DESTINO CLIENTE MAX */}
            <Marker
              position={{ lat: targetLat, lng: targetLng }}
              title="Punto de Recolección (Max)"
            />

            {/* MARCADOR VEHICULO CHOFER ACTUAL */}
            <Marker
              position={{ lat: currentDriver.lat, lng: currentDriver.lng }}
              title={`${currentDriver.name} (${currentDriver.unit})`}
            />

            {/* TRAZO DE RUTA SOBRE CALLES REALES (OSRM ENGINE DE BOXEE) */}
            {osrmRoutePoints.length > 1 && (
              <Polyline
                path={osrmRoutePoints}
                options={{
                  strokeColor: '#FF6D00',
                  strokeWeight: 5,
                  strokeOpacity: 0.85,
                }}
              />
            )}
          </MapaBase>
        </div>

        {/* MODAL PARA REASIGNAR CHOFER CON VALIDACION DE REGLA DE 3 KM */}
        {showDriverAssignModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-[32px] border-2 border-slate-100 shadow-2xl max-w-md w-full p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Seleccionar Chofer Oficial</h3>
                  <p className="text-xs text-slate-500 font-bold">Asignación manual (Regla de 3 km máximo en ruta).</p>
                </div>
                <button onClick={() => setShowDriverAssignModal(false)} className="text-slate-400 hover:text-slate-600 font-black text-sm">✕</button>
              </div>

              {assignErrorMsg && (
                <div className="bg-rose-50 border-2 border-rose-200 p-3.5 rounded-2xl flex items-start gap-2 text-xs font-bold text-rose-800 animate-in fade-in duration-200">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{assignErrorMsg}</span>
                </div>
              )}

              <div className="flex flex-col gap-3">
                {registeredDrivers.map((driver) => {
                  const distanceKm = getDriverDistanceKm(driver.lat, driver.lng);
                  const isBlocked = driver.status === 'En ruta' && distanceKm > 3.0;

                  return (
                    <button
                      key={driver.id}
                      onClick={() => handleSelectDriver(driver)}
                      className={`p-4 rounded-2xl border-2 flex items-center justify-between transition-all text-left ${
                        assignedDriverId === driver.id
                          ? 'bg-pawsBlue-50 border-pawsBlue-500 text-pawsBlue-700 shadow-sm'
                          : isBlocked
                          ? 'bg-slate-50 border-slate-200 opacity-60'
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

                      <div className="flex flex-col items-end gap-1">
                        {isBlocked ? (
                          <Badge3D variant="slate" className="text-[9px]">⚠️ Bloqueado &gt; 3km</Badge3D>
                        ) : driver.status === 'En ruta' ? (
                          <Badge3D variant="amber" className="text-[9px]">⚡ {distanceKm.toFixed(1)} km</Badge3D>
                        ) : (
                          <Badge3D variant="green" className="text-[9px]">🅿️ En Base</Badge3D>
                        )}
                      </div>
                    </button>
                  );
                })}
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

export default function AdminFleetTrackingPage() {
  return (
    <AppointmentsProvider>
      <BranchesProvider>
        <GoogleMapsProvider>
          <AdminFleetTrackingContent />
        </GoogleMapsProvider>
      </BranchesProvider>
    </AppointmentsProvider>
  );
}

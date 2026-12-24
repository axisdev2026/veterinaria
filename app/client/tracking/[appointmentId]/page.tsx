'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card3D } from '@/components/ui/Card3D';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { GoogleMapsProvider } from '@/lib/GoogleMapsContext';
import { BranchesProvider, useBranches } from '@/lib/BranchesContext';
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
  AlertCircle,
  RefreshCw
} from 'lucide-react';

function ClientTrackingContent() {
  const { activeBranch } = useBranches();

  // Coordenadas del Domicilio del Cliente (Destino)
  const clientLat = 19.4020;
  const clientLng = -99.1650;

  // Estado de Asignación del Chofer (Inspirado en Boxee)
  const [hasAssignedDriver, setHasAssignedDriver] = useState(false);

  // Datos del Chofer Asignado (Mario López - Unidad 1)
  const driverData = {
    name: 'Mario López',
    unit: 'Unidad 1',
    plates: 'JX-1920',
    vehicle: 'Nissan March 2024',
    phone: '+52 55 1234 5678',
    photoUrl: 'https://randomuser.me/api/portraits/men/44.jpg',
    lat: 19.3920,
    lng: -99.1720,
  };

  const vetData = {
    name: 'Dr. Roberto Silva',
    photoUrl: 'https://randomuser.me/api/portraits/men/32.jpg'
  };

  // Puntos de la ruta real OSRM (calles reales de la ciudad)
  const [osrmRoutePoints, setOsrmRoutePoints] = useState<{ lat: number; lng: number }[]>([]);

  // Cálculo de distancia en KM y ETA dinámico real
  const distanceKm = Math.sqrt(
    Math.pow((driverData.lat - clientLat) * 111.32, 2) +
    Math.pow((driverData.lng - clientLng) * 111.32 * Math.cos((clientLat * Math.PI) / 180), 2)
  );

  const etaMinutesMin = Math.round(distanceKm * 4 + 4);
  const etaMinutesMax = etaMinutesMin + 5;

  // Trazo de ruta sobre calles reales (OSRM API de Boxee)
  useEffect(() => {
    if (!hasAssignedDriver) {
      setOsrmRoutePoints([]);
      return;
    }

    let active = true;
    fetch(
      `https://router.project-osrm.org/route/v1/driving/${driverData.lng},${driverData.lat};${clientLng},${clientLat}?overview=full&geometries=geojson`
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
            { lat: driverData.lat, lng: driverData.lng },
            { lat: clientLat, lng: clientLng }
          ]);
        }
      });

    return () => { active = false; };
  }, [hasAssignedDriver, driverData.lat, driverData.lng]);

  return (
    <div className="relative w-full h-screen bg-[#F0F2F5] overflow-hidden font-sans">

      {/* CONTROLES SIMULADORES DE ESTADO (Para Pruebas en Vivo) */}
      <div className="absolute top-4 left-4 z-40 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-2xl shadow-xl border border-slate-700 flex items-center gap-1.5">
        <span className="text-[10px] font-black uppercase text-slate-300 px-2">Estado Demo:</span>
        <button
          onClick={() => setHasAssignedDriver(false)}
          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
            !hasAssignedDriver ? 'bg-amber-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          ⏳ Sin Chofer Asignado
        </button>
        <button
          onClick={() => setHasAssignedDriver(true)}
          className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
            hasAssignedDriver ? 'bg-emerald-500 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          🚗 Chofer en Ruta (Mario López)
        </button>
      </div>

      {/* 1. MAPA INTERACTIVO GOOGLE MAPS (ESTILO BOXEE / SILVER UBER) */}
      <div className="absolute inset-0 z-0">
        <MapaBase
          centro={{ lat: hasAssignedDriver ? (driverData.lat + clientLat) / 2 : activeBranch.lat, lng: hasAssignedDriver ? (driverData.lng + clientLng) / 2 : activeBranch.lng }}
          zoom={14}
          className="w-full h-full rounded-none"
          style={{ borderRadius: 0, height: '100%' }}
        >
          {/* MARCADOR BASE CLINICA */}
          <Marker
            position={{ lat: activeBranch.lat, lng: activeBranch.lng }}
            title={activeBranch.name}
          />

          {/* MARCADOR DOMICILIO CLIENTE */}
          <Marker
            position={{ lat: clientLat, lng: clientLng }}
            title="Tu Domicilio (Punto de Recolección)"
          />

          {/* MARCADOR VEHICULO EN MOVIMIENTO (SOLO SI TIENE CHOFER ASIGNADO) */}
          {hasAssignedDriver && (
            <Marker
              position={{ lat: driverData.lat, lng: driverData.lng }}
              title={`${driverData.name} (${driverData.unit})`}
            />
          )}

          {/* TRAZO DE RUTA OSRM SOBRE CALLES REALES (BOXEE) */}
          {hasAssignedDriver && osrmRoutePoints.length > 1 && (
            <Polyline
              path={osrmRoutePoints}
              options={{
                strokeColor: '#10B981',
                strokeWeight: 6,
                strokeOpacity: 0.9,
              }}
            />
          )}
        </MapaBase>
      </div>

      {/* 2. TOP UI LAYER (Indicadores Flotantes & ETA Dinámico) */}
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

        {/* TARJETA CABECERA DE ESTADO Y ETA REAL */}
        <div className="flex flex-col gap-2 drop-shadow-[0_2px_4px_rgba(255,255,255,0.9)]">
          {!hasAssignedDriver ? (
            /* ESTADO 1: EN ESPERA DE ASIGNACIÓN (SIN CHOFER NI FALSO "EN CAMINO") */
            <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-amber-300 shadow-xl flex flex-col gap-2 max-w-md">
              <Badge3D variant="amber" className="w-fit flex items-center gap-1.5 animate-pulse">
                <Clock className="w-3.5 h-3.5" /> ⏳ En Espera de Asignación
              </Badge3D>
              <h1 className="text-2xl font-black text-slate-900">Asignando Unidad Móvil</h1>
              <p className="text-xs font-bold text-slate-600 leading-snug">
                Tu cita a domicilio está confirmada. La sucursal <strong>{activeBranch.name}</strong> está asignando un chofer disponible en la base para iniciar el traslado.
              </p>
            </div>
          ) : (
            /* ESTADO 2: CHOFER ASIGNADO EN CAMINO CON ETA DINÁMICO REAL */
            <div className="bg-white/95 backdrop-blur-md p-5 rounded-[28px] border-2 border-emerald-400 shadow-xl flex flex-col gap-2 max-w-md animate-in fade-in duration-200">
              <Badge3D variant="green" className="w-fit flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5" /> 🚗 Repartidor en Camino
              </Badge3D>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight leading-none">
                Llega en ~{etaMinutesMin} - {etaMinutesMax} min
              </h1>
              <p className="text-xs font-bold text-slate-600 mt-0.5">
                La unidad se encuentra a <strong>{distanceKm.toFixed(1)} km</strong> de tu domicilio siguiendo calles reales.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. BOTTOM SHEET (Panel Inferior con Datos del Chofer y Médico) */}
      <div className="absolute bottom-0 left-0 right-0 z-30 bg-white rounded-t-[36px] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] pb-8 pt-6 px-6 flex flex-col gap-5 max-h-[50vh] overflow-y-auto">

        {/* Tracker Steps */}
        <div className="relative flex justify-between items-start pt-2 px-2">
          <div className="absolute top-5 left-10 right-10 h-1 bg-slate-100 -z-10" />

          {/* 1. Confirmado */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md border-2 border-white">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-black text-slate-900 leading-tight">Confirmado</span>
            </div>
          </div>

          {/* 2. Asignado / En Camino */}
          <div className="flex flex-col items-center gap-2">
            <div className={`w-11 h-11 rounded-full text-white flex items-center justify-center shadow-md border-2 border-white ${
              hasAssignedDriver ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
            }`}>
              <span className="text-lg">{hasAssignedDriver ? '🚗' : '⏳'}</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className={`text-[11px] font-black leading-tight ${hasAssignedDriver ? 'text-emerald-700' : 'text-amber-700'}`}>
                {hasAssignedDriver ? 'En camino' : 'Asignando'}
              </span>
            </div>
          </div>

          {/* 3. En Atención */}
          <div className="flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border-2 border-white text-slate-400">
              <span className="text-lg">🩺</span>
            </div>
            <div className="flex flex-col items-center text-center">
              <span className="text-[11px] font-bold text-slate-400 leading-tight">En Atención</span>
            </div>
          </div>
        </div>

        <div className="h-px bg-slate-100 w-full" />

        {/* Roles Details */}
        <div className="flex flex-col gap-3">

          {/* Médico Veterinario A Bordo */}
          <div className="flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-3">
              <img src={vetData.photoUrl} alt="Vet" className="w-11 h-11 rounded-full object-cover shadow-sm border border-slate-200" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1">
                  <User className="w-3 h-3" /> Médico a bordo
                </span>
                <h3 className="text-sm font-black text-slate-900">{vetData.name}</h3>
              </div>
            </div>
          </div>

          {/* Chofer / Unidad Asignada */}
          {hasAssignedDriver ? (
            <div className="flex items-center justify-between bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-200 shadow-sm animate-in fade-in duration-200">
              <div className="flex items-center gap-3">
                <img src={driverData.photoUrl} alt="Driver" className="w-11 h-11 rounded-full object-cover shadow-sm border border-emerald-300" />
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-emerald-800 uppercase flex items-center gap-1">
                    <Car className="w-3 h-3" /> Chofer Asignado ({driverData.unit})
                  </span>
                  <h3 className="text-sm font-black text-slate-900">{driverData.name}</h3>
                  <span className="text-[10px] font-bold text-slate-500 mt-0.5">
                    {driverData.vehicle} • <strong className="text-slate-900">{driverData.plates}</strong>
                  </span>
                </div>
              </div>

              <a href={`tel:${driverData.phone}`} className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md hover:bg-emerald-700">
                <Phone className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-center flex flex-col gap-1">
              <span className="text-xs font-black text-slate-700">Unidad Móvil por Asignar</span>
              <span className="text-[10px] text-slate-500 font-bold">
                Recibirás una notificación cuando el chofer sea asignado por la sucursal.
              </span>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}

export default function ClientUberTrackingPage() {
  return (
    <BranchesProvider>
      <GoogleMapsProvider>
        <ClientTrackingContent />
      </GoogleMapsProvider>
    </BranchesProvider>
  );
}

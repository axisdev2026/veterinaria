'use client';

import React, { useState, useEffect } from 'react';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import {
  MapPin,
  Navigation,
  Search,
  CheckCircle2,
  AlertCircle,
  Compass,
  Layers,
  ZoomIn,
  ZoomOut,
  Sparkles
} from 'lucide-react';

export interface MapPinLocation {
  lat: number;
  lng: number;
  address: string;
}

export interface MapPinPickerProps {
  initialLat?: number;
  initialLng?: number;
  initialAddress?: string;
  onLocationSelect?: (location: MapPinLocation) => void;
  label?: string;
  height?: string;
}

export const MapPinPicker: React.FC<MapPinPickerProps> = ({
  initialLat = 19.432608,
  initialLng = -99.133209,
  initialAddress = 'Av. Insurgentes Sur #1204, Ciudad de México',
  onLocationSelect,
  label = 'Selecciona la Ubicación en el Mapa',
  height = 'h-72'
}) => {
  const [lat, setLat] = useState<number>(initialLat);
  const [lng, setLng] = useState<number>(initialLng);
  const [address, setAddress] = useState<string>(initialAddress);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [gpsErrorMsg, setGpsErrorMsg] = useState<string>('');
  const [zoomLevel, setZoomLevel] = useState<number>(15);

  // Preset sample locations for instant search autocomplete simulation
  const sampleLocations = [
    { name: 'Av. Insurgentes Sur 1204, Del Valle', lat: 19.3824, lng: -99.1762 },
    { name: 'Plaza Satélite Local 45, Naucalpan', lat: 19.5101, lng: -99.2341 },
    { name: 'Av. Paseo de la Reforma 222, Cuauhtémoc', lat: 19.4290, lng: -99.1620 },
    { name: 'Av. Santa Fe 480, Cuajimalpa', lat: 19.3622, lng: -99.2589 },
    { name: 'Polanco V Sección, Miguel Hidalgo', lat: 19.4335, lng: -99.1912 },
  ];

  const filteredSuggestions = searchQuery.trim()
    ? sampleLocations.filter(loc => loc.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  useEffect(() => {
    if (onLocationSelect) {
      onLocationSelect({ lat, lng, address });
    }
  }, [lat, lng, address]);

  // Handle GPS Geolocator Permission & Capture
  const handleRequestGPS = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsErrorMsg('La geolocalización por GPS no está soportada en este navegador.');
      return;
    }

    setGpsStatus('loading');
    setGpsErrorMsg('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        setLat(userLat);
        setLng(userLng);
        const newAddress = `Ubicación GPS Exacta (${userLat.toFixed(4)}, ${userLng.toFixed(4)})`;
        setAddress(newAddress);
        setGpsStatus('success');
      },
      (error) => {
        setGpsStatus('error');
        if (error.code === error.PERMISSION_DENIED) {
          setGpsErrorMsg('Permiso de GPS denegado por el usuario.');
        } else {
          setGpsErrorMsg('No se pudo obtener la posición GPS actual.');
        }
        // Fallback simulated GPS coordinates for testing
        const fallbackLat = 19.4326 + (Math.random() * 0.01 - 0.005);
        const fallbackLng = -99.1332 + (Math.random() * 0.01 - 0.005);
        setLat(fallbackLat);
        setLng(fallbackLng);
        setAddress('Ubicación Detectada (Av. Insurgentes Sur #1204)');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Map click handler to set PIN
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const deltaLat = ((clickY / rect.height) - 0.5) * -0.01;
    const deltaLng = ((clickX / rect.width) - 0.5) * 0.01;

    const newLat = lat + deltaLat;
    const newLng = lng + deltaLng;

    setLat(newLat);
    setLng(newLng);
    setAddress(`Punto Ajustado en Mapa (${newLat.toFixed(4)}, ${newLng.toFixed(4)})`);
  };

  return (
    <div className="flex flex-col gap-3 font-sans">
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-pawsBlue-600" /> {label}
          </label>
          {gpsStatus === 'success' && (
            <Badge3D variant="green" className="text-[9px]">
              GPS Conectado
            </Badge3D>
          )}
        </div>
      )}

      {/* GPS Button & Search Header */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Button3D
          type="button"
          variant="blue"
          size="sm"
          onClick={handleRequestGPS}
          disabled={gpsStatus === 'loading'}
          icon={<Navigation className={`w-4 h-4 ${gpsStatus === 'loading' ? 'animate-spin' : ''}`} />}
          className="shrink-0"
        >
          {gpsStatus === 'loading' ? 'Obteniendo GPS...' : '📍 Usar mi ubicación actual (GPS)'}
        </Button3D>

        {/* Autocomplete Search */}
        <div className="relative flex-1">
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar dirección estilo Google Maps..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs font-bold bg-white border-2 border-slate-200 rounded-2xl py-2.5 pl-9 pr-3 text-slate-800 focus:border-pawsBlue-500 focus:outline-none shadow-xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>

          {/* Search Suggestions Dropdown */}
          {filteredSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border-2 border-slate-200 rounded-2xl shadow-xl z-30 max-h-40 overflow-y-auto">
              {filteredSuggestions.map((loc, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setLat(loc.lat);
                    setLng(loc.lng);
                    setAddress(loc.name);
                    setSearchQuery('');
                  }}
                  className="w-full text-left p-2.5 text-xs font-bold text-slate-700 hover:bg-pawsBlue-50 hover:text-pawsBlue-700 border-b border-slate-100 last:border-0 flex items-center gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{loc.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {gpsErrorMsg && (
        <p className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5" /> {gpsErrorMsg}
        </p>
      )}

      {/* MAP CANVAS INTERACTIVO CON PIN ARRASTRABLE */}
      <div
        onClick={handleMapClick}
        className={`relative ${height} rounded-3xl overflow-hidden border-2 border-slate-200 shadow-inner cursor-crosshair group select-none`}
      >
        {/* Background Street Map Texture */}
        <div
          className="absolute inset-0 bg-[#e5e3df] transition-all duration-300"
          style={{
            backgroundImage: 'url("https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&q=80&w=1200")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: 'contrast(1.05) brightness(0.95)'
          }}
        />

        {/* Map Grid overlay */}
        <div className="absolute inset-0 bg-slate-900/10 pointer-events-none" />

        {/* Floating Controls */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-20">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomLevel(prev => Math.min(prev + 1, 18)); }}
            className="w-8 h-8 rounded-xl bg-white shadow-md flex items-center justify-center text-slate-700 font-black hover:bg-slate-50 border border-slate-200"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setZoomLevel(prev => Math.max(prev - 1, 10)); }}
            className="w-8 h-8 rounded-xl bg-white shadow-md flex items-center justify-center text-slate-700 font-black hover:bg-slate-50 border border-slate-200"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
        </div>

        {/* Watermark Google style */}
        <div className="absolute bottom-2 left-3 z-10 flex items-center gap-1 opacity-75">
          <span className="font-extrabold text-[11px] text-slate-800 drop-shadow">Google Maps</span>
        </div>

        {/* CENTERED DRAGGABLE 3D PIN */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-full z-20 pointer-events-none flex flex-col items-center">
          {/* Pulsing Target Ring */}
          <div className="w-10 h-10 rounded-full border-2 border-pawsBlue-500 bg-pawsBlue-500/20 animate-ping absolute top-4" />

          {/* 3D Map Pin Icon */}
          <div className="relative flex flex-col items-center animate-bounce">
            <div className="w-11 h-11 bg-rose-600 rounded-full flex items-center justify-center text-white shadow-2xl border-2 border-white">
              <MapPin className="w-6 h-6 fill-current" />
            </div>
            <div className="w-3 h-3 bg-rose-700 rotate-45 -mt-2 rounded-xs border-r border-b border-white" />
          </div>

          {/* Pin Shadow */}
          <div className="w-6 h-2 bg-slate-900/40 blur-xs rounded-full mt-1" />
        </div>

        {/* Helper Instructions Banner */}
        <div className="absolute bottom-2 right-3 z-10 bg-slate-900/80 backdrop-blur-sm text-white px-2.5 py-1 rounded-xl text-[10px] font-bold">
          Haz clic para ajustar la posición del PIN
        </div>
      </div>

      {/* Selected Address Readout */}
      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
          <span className="text-xs font-bold text-slate-800 truncate">{address}</span>
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-slate-500 shrink-0">
          <span>Lat: {lat.toFixed(5)}</span>
          <span>Lng: {lng.toFixed(5)}</span>
        </div>
      </div>
    </div>
  );
};

'use client';

import React, { useMemo } from 'react';
import { GoogleMap } from '@react-google-maps/api';
import { useGoogleMaps } from '@/lib/GoogleMapsContext';
import { Loader2, Map as MapIcon, AlertTriangle } from 'lucide-react';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface MapaBaseProps {
  centro: LatLngPoint | [number, number];
  zoom?: number;
  className?: string;
  style?: React.CSSProperties;
  opciones?: google.maps.MapOptions;
  onClick?: (point: LatLngPoint) => void;
  onLoad?: (map: google.maps.Map) => void;
  onUnmount?: (map: google.maps.Map) => void;
  children?: React.ReactNode;
}

const aLatLng = (p: LatLngPoint | [number, number]): LatLngPoint =>
  Array.isArray(p) ? { lat: p[0], lng: p[1] } : p;

// Estilo Vectorial Minimalista Silver / Uber Style para Google Maps API
export const ESTILO_MAPA_SILVER_UBER: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#f5f5f5' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#f5f5f5' }] },
  { featureType: 'administrative.land_parcel', elementType: 'labels.text.fill', stylers: [{ color: '#bdbdbd' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#e5e5e5' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.arterial', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#dadada' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#e5e5e5' }] },
  { featureType: 'transit.station', elementType: 'geometry', stylers: [{ color: '#eeeeee' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#c9c9c9' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
];

export function MapaBase({
  centro,
  zoom = 15,
  className = '',
  style,
  opciones = {},
  onClick,
  onLoad,
  onUnmount,
  children,
}: MapaBaseProps) {
  const { estado, error } = useGoogleMaps();
  const centroMemo = useMemo(() => aLatLng(centro), [centro]);

  const opcionesMemo = useMemo(
    (): google.maps.MapOptions => ({
      zoomControl: true,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      gestureHandling: 'greedy',
      clickableIcons: false,
      styles: ESTILO_MAPA_SILVER_UBER,
      ...opciones,
    }),
    [opciones]
  );

  const containerStyle = useMemo(
    () => ({
      width: '100%',
      height: '100%',
      minHeight: '220px',
      borderRadius: '24px',
      ...style,
    }),
    [style]
  );

  if (estado === 'cargando') {
    return (
      <div className={`w-full flex flex-col items-center justify-center gap-2 text-center rounded-3xl border border-slate-200 bg-slate-50 p-6 min-h-[220px] ${className}`} style={style}>
        <Loader2 className="w-6 h-6 text-pawsBlue-600 animate-spin" />
        <p className="text-xs font-black text-slate-600">Cargando Google Maps (Silver Uber Style)...</p>
      </div>
    );
  }

  if (estado === 'error' || error) {
    return (
      <div className={`w-full flex flex-col items-center justify-center gap-2 text-center rounded-3xl border border-rose-200 bg-rose-50 p-6 min-h-[220px] ${className}`} style={style}>
        <AlertTriangle className="w-6 h-6 text-rose-500" />
        <p className="text-xs font-black text-rose-700">Error al cargar Google Maps</p>
        <p className="text-[11px] font-bold text-slate-500 max-w-sm">{error || 'Verifica la clave API en tu .env.local'}</p>
      </div>
    );
  }

  if (estado === 'sin_clave') {
    return (
      <div className={`w-full flex flex-col items-center justify-center gap-2 text-center rounded-3xl border border-slate-200 bg-slate-50 p-6 min-h-[220px] ${className}`} style={style}>
        <MapIcon className="w-6 h-6 text-slate-400" />
        <p className="text-xs font-black text-slate-700">Google Maps no configurado</p>
        <p className="text-[11px] font-bold text-slate-500 max-w-sm">Configura NEXT_PUBLIC_GOOGLE_MAPS_API_KEY en tu .env.local</p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerClassName={`rounded-3xl overflow-hidden ${className}`.trim()}
      mapContainerStyle={containerStyle}
      center={centroMemo}
      zoom={zoom}
      onLoad={onLoad}
      onUnmount={onUnmount}
      onClick={(e) => {
        if (e.latLng && onClick) {
          onClick({ lat: e.latLng.lat(), lng: e.latLng.lng() });
        }
      }}
      options={opcionesMemo}
    >
      {children}
    </GoogleMap>
  );
}

export default MapaBase;

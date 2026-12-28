'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Marker } from '@react-google-maps/api';
import MapaBase, { LatLngPoint } from '@/components/mapa/MapaBase';
import { useGoogleMaps } from '@/lib/GoogleMapsContext';
import { Button3D } from '@/components/ui/Button3D';
import { Badge3D } from '@/components/ui/Badge3D';
import { Input3D } from '@/components/ui/Input3D';
import { Search, Loader2, Navigation, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';

export interface DireccionCompleta {
  calle?: string;
  numero?: string;
  colonia?: string;
  codigo_postal?: string;
  ciudad?: string;
  municipio?: string;
  estado?: string;
  lat?: number;
  lng?: number;
  formatted_address?: string;
}

export interface BuscadorDireccionMapsProps {
  valor?: DireccionCompleta;
  onChange?: (datos: DireccionCompleta) => void;
  centroInicial?: [number, number] | LatLngPoint;
  label?: string;
  alturaMapa?: number;
}

// Convierte los componentes de dirección de Google (Place o Geocoder) en los
// campos de la dirección: calle, número, colonia, CP, municipio y estado (Algoritmo de Boxee).
const datosDeComponentes = (componentes: google.maps.GeocoderAddressComponent[] = []): DireccionCompleta => {
  const comp = (tipo: string) => componentes.find((c) => c.types.includes(tipo));
  const sub = comp('sublocality_level_1') || comp('sublocality') || comp('neighborhood');
  const municipio =
    comp('administrative_area_level_2') ||
    comp('administrative_area_level_3') ||
    comp('locality');
  return {
    calle: comp('route')?.long_name || '',
    numero: comp('street_number')?.long_name || '',
    colonia: sub?.long_name || '',
    codigo_postal: comp('postal_code')?.long_name || '',
    ciudad: (comp('locality') || comp('postal_town') || comp('administrative_area_level_2'))?.long_name || '',
    municipio: municipio?.long_name || '',
    estado: comp('administrative_area_level_1')?.long_name || '',
  };
};

const componerDireccion = (v: DireccionCompleta = {}) =>
  [
    [v.calle, v.numero].filter(Boolean).join(' '),
    v.colonia,
    v.codigo_postal,
    v.municipio || v.ciudad,
    v.estado,
  ]
    .filter(Boolean)
    .join(', ');

export default function BuscadorDireccionMaps({
  valor,
  onChange,
  centroInicial = { lat: 19.3824, lng: -99.1762 },
  label = 'Busca tu dirección o ajusta el PIN en el mapa',
  alturaMapa = 260,
}: BuscadorDireccionMapsProps) {
  const { scriptListo, estado } = useGoogleMaps();
  const [texto, setTexto] = useState('');
  const [centro, setCentro] = useState<LatLngPoint>(
    Array.isArray(centroInicial)
      ? { lat: centroInicial[0], lng: centroInicial[1] }
      : centroInicial
  );
  const [zoom, setZoom] = useState(15);
  const [pin, setPin] = useState<LatLngPoint | null>(
    Array.isArray(centroInicial)
      ? { lat: centroInicial[0], lng: centroInicial[1] }
      : centroInicial
  );
  const [detectando, setDetectando] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const refInput = useRef<HTMLInputElement>(null);
  const refWidget = useRef<google.maps.places.Autocomplete | null>(null);
  const refGeocoder = useRef<google.maps.Geocoder | null>(null);
  const refOnChange = useRef(onChange);
  refOnChange.current = onChange;
  const refValor = useRef(valor);
  refValor.current = valor;

  // Autocompletado de Google Places sobre el campo de búsqueda (Restringido a México).
  useEffect(() => {
    const maps = window.google?.maps;
    if (!scriptListo || !maps?.places || !refInput.current) return;
    if (refWidget.current) return;

    try {
      const widget = new maps.places.Autocomplete(refInput.current, {
        fields: ['address_components', 'geometry', 'formatted_address'],
        types: ['address'],
        componentRestrictions: { country: 'mx' },
      });

      widget.addListener('place_changed', () => {
        const lugar = widget.getPlace();
        if (!lugar) return;
        const geo = lugar.geometry?.location;
        const datos = datosDeComponentes(lugar.address_components || []);
        const formatted = lugar.formatted_address || componerDireccion(datos);
        if (geo) {
          const lat = geo.lat();
          const lng = geo.lng();
          datos.lat = lat;
          datos.lng = lng;
          setPin({ lat, lng });
          setCentro({ lat, lng });
          setZoom(16);
        }
        datos.formatted_address = formatted;
        setTexto(formatted);
        refOnChange.current?.(datos);
      });

      refWidget.current = widget;
    } catch (e) {
      console.warn('Error al iniciar Autocomplete de Places:', e);
    }

    return () => {
      if (window.google?.maps && refWidget.current) {
        window.google.maps.event.clearInstanceListeners(refWidget.current);
      }
      refWidget.current = null;
    };
  }, [scriptListo]);

  // Actualiza la posición desde el toque o arrastre del PIN en el mapa
  const actualizarDesdePunto = async (lat: number, lng: number) => {
    setPin({ lat, lng });
    setCentro({ lat, lng });
    const maps = window.google?.maps;
    if (!maps?.Geocoder) {
      refOnChange.current?.({ lat, lng, formatted_address: `Punto en mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
      return;
    }

    setDetectando(true);
    try {
      if (!refGeocoder.current) refGeocoder.current = new maps.Geocoder();
      const res = await refGeocoder.current.geocode({
        location: { lat, lng },
        region: 'mx',
        language: 'es',
      });

      const r =
        (res?.results || []).find((x) => x.types?.includes('street_address')) ||
        res?.results?.[0] ||
        null;

      if (r) {
        const datos = datosDeComponentes(r.address_components || []);
        datos.lat = lat;
        datos.lng = lng;
        datos.formatted_address = r.formatted_address;
        setTexto(r.formatted_address || '');
        refOnChange.current?.(datos);
      } else {
        refOnChange.current?.({ lat, lng, formatted_address: `Punto en mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
      }
    } catch (e) {
      refOnChange.current?.({ lat, lng, formatted_address: `Punto en mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
    } finally {
      setDetectando(false);
    }
  };

  // Captura de posición GPS
  const handleGPSRequest = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setGpsStatus('success');
        actualizarDesdePunto(lat, lng);
      },
      () => {
        setGpsStatus('error');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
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
          {gpsStatus === 'error' && (
            <Badge3D variant="amber" className="text-[9px]">
              Sin permiso de ubicación
            </Badge3D>
          )}
        </div>
      )}

      {/* Buscador de Google Places & Boton GPS */}
      <div className="flex flex-col sm:flex-row gap-2">
        <Button3D
          type="button"
          variant="blue"
          size="sm"
          onClick={handleGPSRequest}
          disabled={gpsStatus === 'loading'}
          icon={<Navigation className={`w-4 h-4 ${gpsStatus === 'loading' ? 'animate-spin' : ''}`} />}
          className="shrink-0"
        >
          {gpsStatus === 'loading' ? 'Obteniendo GPS...' : '📍 Usar mi ubicación actual (GPS)'}
        </Button3D>

        <div className="relative flex-1">
          <input
            ref={refInput}
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Busca tu dirección: calle, número, colonia..."
            className="w-full text-xs font-bold bg-white border-2 border-slate-200 rounded-2xl py-2.5 pl-9 pr-3 text-slate-800 focus:border-pawsBlue-500 focus:outline-none shadow-xs"
            autoComplete="off"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
        </div>
      </div>

      {gpsStatus === 'error' && (
        <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-[11px] font-semibold text-rose-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            No pudimos obtener tu ubicación. Permite el acceso a la ubicación en tu navegador o
            escribe tu dirección arriba / toca el mapa para fijar el PIN.
          </span>
        </div>
      )}

      {/* MAPA BASE CON ESTILO SILVER UBER */}
      <MapaBase
        centro={centro}
        zoom={zoom}
        onClick={({ lat, lng }) => actualizarDesdePunto(lat, lng)}
        style={{ height: alturaMapa }}
        className="border-2 border-slate-200 shadow-sm"
      >
        {pin && (
          <Marker
            position={pin}
            draggable
            onDragEnd={(e) => {
              if (e.latLng) {
                actualizarDesdePunto(e.latLng.lat(), e.latLng.lng());
              }
            }}
            title="Arrastra para ajustar el punto exacto"
          />
        )}
      </MapaBase>

      {/* Leyenda y feedback */}
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
        <span className="flex items-center gap-1.5 truncate">
          {detectando ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-pawsBlue-600 animate-spin shrink-0" />
              <span>Detectando dirección con Google Geocoder...</span>
            </>
          ) : (
            <>
              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">{texto || 'Arrastra el PIN o toca el mapa para ajustar la dirección.'}</span>
            </>
          )}
        </span>

        {pin && (
          <span className="text-[10px] font-mono text-slate-400 shrink-0">
            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
          </span>
        )}
      </div>
    </div>
  );
}

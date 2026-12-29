'use client';

import React from 'react';
import { Marker, Polyline } from '@react-google-maps/api';
import type { RoutePoint } from '@/lib/operations/route';

export const aLatLng = (p: RoutePoint | [number, number]): { lat: number; lng: number } =>
  Array.isArray(p) ? { lat: p[0], lng: p[1] } : p;

const svgAUrl = (svg: string): string =>
  svg.startsWith('data:image/svg+xml')
    ? svg
    : `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;

export interface MarcadorSvgProps {
  posicion: RoutePoint;
  svg: string;
  ancho: number;
  alto: number;
  anclaX: number;
  anclaY: number;
  titulo?: string;
  opacidad?: number;
  zIndex?: number;
  onClick?: () => void;
}

/** Marcador con icono SVG (pines de domicilio/clínica y vehículo con rumbo). */
export function MarcadorSvg({
  posicion,
  svg,
  ancho,
  alto,
  anclaX,
  anclaY,
  titulo,
  opacidad = 1,
  zIndex,
  onClick,
}: MarcadorSvgProps) {
  const icon = React.useMemo(
    () => ({
      url: svgAUrl(svg),
      scaledSize: new google.maps.Size(ancho, alto),
      anchor: new google.maps.Point(anclaX, anclaY),
    }),
    [svg, ancho, alto, anclaX, anclaY]
  );

  return (
    <Marker
      position={aLatLng(posicion)}
      title={titulo}
      opacity={opacidad}
      zIndex={zIndex}
      onClick={onClick}
      icon={icon}
    />
  );
}

export interface LineaProps {
  puntos: RoutePoint[];
  color: string;
  grosor?: number;
  opacidad?: number;
  punteada?: boolean;
  zIndex?: number;
}

/** Trazo de ruta real (glow + sólido) o línea punteada de respaldo. */
export function Linea({ puntos, color, grosor = 5, opacidad = 1, punteada = false, zIndex }: LineaProps) {
  if (!puntos || puntos.length < 2) return null;
  const options: google.maps.PolylineOptions = punteada
    ? {
        zIndex,
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeColor: color,
              strokeOpacity: opacidad,
              strokeWeight: Math.max(2, grosor * 0.6),
              scale: 2.5,
            },
            offset: '0',
            repeat: '16px',
          },
        ],
      }
    : {
        zIndex,
        strokeColor: color,
        strokeWeight: grosor,
        strokeOpacity: opacidad,
      };
  return <Polyline path={puntos.map(aLatLng)} options={options} />;
}

'use client';

import { useEffect, useRef } from 'react';
import { useGoogleMap } from '@react-google-maps/api';
import type { RoutePoint } from '@/lib/operations/route';
import { aLatLng } from './PiezasMapa';

/**
 * Encuadra la ruta/puntos cuando cambia `clave` (cambio de traslado o de ruta),
 * con tope de zoom para que no se acerque de más en rutas cortas.
 */
export function AjustarVista({
  puntos,
  clave,
  margen = 66,
  zoomMax = 15,
  padding,
}: {
  puntos: Array<RoutePoint | null | undefined>;
  clave: string;
  margen?: number;
  zoomMax?: number;
  padding?: google.maps.Padding;
}) {
  const map = useGoogleMap();
  const ultimaClaveRef = useRef<string>('');

  useEffect(() => {
    if (!map || !window.google?.maps || ultimaClaveRef.current === clave) return;
    const validos = puntos.filter(
      (p): p is RoutePoint =>
        p != null && Number.isFinite(p.lat) && Number.isFinite(p.lng)
    );
    if (validos.length === 0) return;
    ultimaClaveRef.current = clave;
    if (validos.length === 1) {
      map.panTo(aLatLng(validos[0]));
      return;
    }
    const limites = new window.google.maps.LatLngBounds();
    validos.forEach((p) => limites.extend(aLatLng(p)));
    if (padding) {
      map.fitBounds(limites, padding);
    } else {
      map.fitBounds(limites, margen);
    }
    const eventos = window.google!.maps.event;
    const escucha = eventos.addListenerOnce(map, 'idle', () => {
      if ((map.getZoom() ?? 0) > zoomMax) map.setZoom(zoomMax);
    });
    return () => {
      eventos.removeListener(escucha);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, clave]);

  return null;
}

/** Avisa cuando el usuario arrastra/mueve el mapa (para pausar el auto-seguimiento). */
export function InteraccionMapa({ onDrag }: { onDrag: () => void }) {
  const map = useGoogleMap();
  const cbRef = useRef(onDrag);
  cbRef.current = onDrag;

  useEffect(() => {
    if (!map || !window.google?.maps) return undefined;
    const drag = map.addListener('dragstart', () => cbRef.current());
    return () => {
      window.google!.maps?.event.removeListener(drag);
    };
  }, [map]);

  return null;
}

/** Cámara que sigue al vehículo hasta que el usuario arrastra el mapa. */
export function SeguirVehiculo({
  activo,
  posicion,
  seguirKey = 0,
  zoomMin,
}: {
  activo: boolean;
  posicion: RoutePoint | null;
  seguirKey?: number;
  zoomMin?: number;
}) {
  const map = useGoogleMap();
  const usuarioMueveRef = useRef(false);
  const keyRef = useRef(seguirKey);

  useEffect(() => {
    if (seguirKey !== keyRef.current) {
      keyRef.current = seguirKey;
      usuarioMueveRef.current = false;
    }
  }, [seguirKey]);

  useEffect(() => {
    if (!map || !window.google?.maps) return undefined;
    const drag = map.addListener('dragstart', () => {
      usuarioMueveRef.current = true;
    });
    return () => {
      window.google!.maps?.event.removeListener(drag);
    };
  }, [map]);

  useEffect(() => {
    if (!activo || !posicion || !map || usuarioMueveRef.current) return;
    map.panTo(aLatLng(posicion));
    if (zoomMin != null && (map.getZoom() ?? 0) < zoomMin) {
      map.setZoom(zoomMin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, posicion?.lat, posicion?.lng, seguirKey]);

  return null;
}

/** Centra una sola vez (al pulsar "Centrar") en la posición indicada. */
export function CentrarEn({
  pos,
  clave,
  zoomMin,
}: {
  pos: RoutePoint | null;
  clave: number;
  zoomMin?: number;
}) {
  const map = useGoogleMap();
  useEffect(() => {
    if (!map || !pos || !window.google?.maps) return;
    map.panTo(aLatLng(pos));
    if (zoomMin != null && (map.getZoom() ?? 0) < zoomMin) map.setZoom(zoomMin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  return null;
}

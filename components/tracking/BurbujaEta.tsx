'use client';

import { useEffect, useRef } from 'react';
import { useGoogleMap } from '@react-google-maps/api';
import type { RoutePoint } from '@/lib/operations/route';

/**
 * Burbuja blanca anclada sobre el vehículo (estilo apps de transporte):
 * "X min de distancia". OverlayView propio para controlar el diseño.
 */
export default function BurbujaEta({
  posicion,
  texto,
}: {
  posicion: RoutePoint;
  texto: string;
}) {
  const map = useGoogleMap();
  const overlayRef = useRef<google.maps.OverlayView | null>(null);
  const cajaRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef(posicion);
  const textoRef = useRef(texto);

  posRef.current = posicion;
  textoRef.current = texto;

  useEffect(() => {
    if (!map || !window.google?.maps) return undefined;

    const div = document.createElement('div');
    div.style.position = 'absolute';
    div.style.pointerEvents = 'none';
    div.style.zIndex = '5';

    const caja = document.createElement('div');
    caja.style.background = '#0f172a';
    caja.style.color = '#ffffff';
    caja.style.fontSize = '11px';
    caja.style.fontWeight = '900';
    caja.style.letterSpacing = '0.02em';
    caja.style.padding = '5px 10px';
    caja.style.borderRadius = '999px';
    caja.style.whiteSpace = 'nowrap';
    caja.style.boxShadow = '0 6px 18px rgba(15, 23, 42, 0.28)';
    caja.style.border = '2px solid #ffffff';

    const pico = document.createElement('div');
    pico.style.position = 'absolute';
    pico.style.left = '50%';
    pico.style.top = '100%';
    pico.style.width = '0';
    pico.style.height = '0';
    pico.style.transform = 'translateX(-50%)';
    pico.style.borderLeft = '6px solid transparent';
    pico.style.borderRight = '6px solid transparent';
    pico.style.borderTop = '7px solid #ffffff';

    div.appendChild(caja);
    div.appendChild(pico);
    cajaRef.current = caja;

    const overlay = new window.google.maps.OverlayView();
    overlay.onAdd = () => {
      overlay.getPanes()?.overlayLayer?.appendChild(div);
    };
    overlay.draw = () => {
      const pos = posRef.current;
      const projection = overlay.getProjection();
      if (!pos || !projection) return;
      const pixel = projection.fromLatLngToDivPixel(
        new window.google.maps.LatLng(pos.lat, pos.lng)
      );
      if (!pixel) return;
      div.style.left = `${pixel.x}px`;
      div.style.top = `${pixel.y - 56}px`;
      div.style.transform = 'translate(-50%, -100%)';
      caja.textContent = textoRef.current;
    };
    overlay.onRemove = () => div.remove();
    overlay.setMap(map);
    overlayRef.current = overlay;

    return () => {
      overlay.setMap(null);
      overlayRef.current = null;
      cajaRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    overlayRef.current?.draw();
  }, [posicion.lat, posicion.lng]);

  useEffect(() => {
    if (cajaRef.current) cajaRef.current.textContent = texto;
  }, [texto]);

  return null;
}

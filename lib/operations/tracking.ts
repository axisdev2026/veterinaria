'use client';

import { useEffect, useRef, useState } from 'react';
import type { DrivingRoute, RoutePoint, RouteStep } from './route';

export const PALETA_VET = {
  esmeralda: '#10B981',
  esmeraldaOscuro: '#047857',
  cian: '#00B8D9',
  azul: '#2563EB',
  naranja: '#FF6D00',
  slate: '#0F172A',
  rojo: '#EF4444',
};

export const CENTRO_DEFECTO: RoutePoint = { lat: 19.3824, lng: -99.1762 };

// ── Geometría de ruta ────────────────────────────────────────────────────────

/** Distancia en metros entre dos puntos */
export function distanciaMetros(a: RoutePoint, b: RoutePoint): number {
  const dLat = (b.lat - a.lat) * 111320;
  const dLng =
    (b.lng - a.lng) * 111320 * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

/** Distancias acumuladas (metros) a lo largo de la polyline */
export function acumuladasRuta(puntos: RoutePoint[]): number[] {
  const d: number[] = [0];
  for (let i = 1; i < puntos.length; i++) {
    d.push(d[i - 1] + distanciaMetros(puntos[i - 1], puntos[i]));
  }
  return d;
}

export function distanciaRutaMetros(puntos: RoutePoint[]): number {
  if (!puntos || puntos.length < 2) return 0;
  return acumuladasRuta(puntos)[puntos.length - 1];
}

/** Metros de ruta donde cae la posición (vértice más cercano) */
export function metrosEnRuta(puntos: RoutePoint[], acum: number[], pos: RoutePoint): number {
  let mejor = 0;
  let mejorD = Infinity;
  for (let i = 0; i < puntos.length; i++) {
    const d = (puntos[i].lat - pos.lat) ** 2 + (puntos[i].lng - pos.lng) ** 2;
    if (d < mejorD) {
      mejorD = d;
      mejor = i;
    }
  }
  return acum[mejor] ?? 0;
}

/** Qué tan lejos (metros) está una posición de la polyline */
export function distanciaFueraRuta(puntos: RoutePoint[], pos: RoutePoint): number {
  let mejorD = Infinity;
  for (let i = 0; i < puntos.length; i++) {
    const dLat = (pos.lat - puntos[i].lat) * 111320;
    const dLng =
      (pos.lng - puntos[i].lng) * 111320 * Math.cos((pos.lat * Math.PI) / 180);
    const m = Math.hypot(dLat, dLng);
    if (m < mejorD) mejorD = m;
  }
  return mejorD;
}

/** Rumbo en grados (0 = norte) entre dos posiciones */
export function rumboEntre(a: RoutePoint, b: RoutePoint): number {
  const dLat = b.lat - a.lat;
  const dLng = (b.lng - a.lng) * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return ((Math.atan2(dLng, dLat) * 180) / Math.PI + 360) % 360;
}

export function formatearDistanciaManiobra(m: number): string {
  if (!Number.isFinite(m)) return '';
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1)} km`;
}

// ── Maniobras / navegación paso a paso ───────────────────────────────────────

export type IconoManiobra =
  | 'flag'
  | 'roundabout'
  | 'uturn'
  | 'left'
  | 'right'
  | 'slight-left'
  | 'slight-right'
  | 'sharp-left'
  | 'sharp-right'
  | 'straight';

export function instruccionDe(paso: Pick<RouteStep, 'type' | 'modifier'>): {
  icono: IconoManiobra;
  texto: string;
} {
  const t = paso?.type || '';
  const m = paso?.modifier || '';
  if (t === 'arrive') return { icono: 'flag', texto: 'Llegaste a tu destino' };
  if (t === 'roundabout' || t === 'rotary' || t === 'roundabout turn')
    return { icono: 'roundabout', texto: 'En la glorieta, toma la salida' };
  if (m === 'uturn') return { icono: 'uturn', texto: 'Da la vuelta en U' };
  if (m === 'left') return { icono: 'left', texto: 'Gira a la izquierda' };
  if (m === 'right') return { icono: 'right', texto: 'Gira a la derecha' };
  if (m === 'slight left') return { icono: 'slight-left', texto: 'Mantente a la izquierda' };
  if (m === 'slight right') return { icono: 'slight-right', texto: 'Mantente a la derecha' };
  if (m === 'sharp left') return { icono: 'sharp-left', texto: 'Gira cerrado a la izquierda' };
  if (m === 'sharp right') return { icono: 'sharp-right', texto: 'Gira cerrado a la derecha' };
  return { icono: 'straight', texto: 'Continúa' };
}

/** Recto o cambio de nombre: el banner dice "hacia {calle}" */
export function esSeguirDerecho(paso: Pick<RouteStep, 'type' | 'modifier'>): boolean {
  const t = paso?.type || '';
  const m = paso?.modifier || '';
  if (t === 'arrive' || t === 'roundabout' || t === 'rotary' || t === 'roundabout turn') return false;
  return ![
    'uturn',
    'left',
    'right',
    'sharp left',
    'sharp right',
    'slight left',
    'slight right',
  ].includes(m);
}

export interface NavegacionActual {
  proxima: RouteStep & { icono: IconoManiobra; texto: string };
  siguiente: (RouteStep & { icono: IconoManiobra; texto: string }) | null;
  restanteM: number;
  calleActual: string;
  calleHacia: string;
  modo: 'giro' | 'hacia' | 'llegada';
  restanteRutaM: number;
  restanteMin: number | null;
}

/** Calcula la maniobra vigente, la siguiente y los metros restantes de ruta. */
export function calcularNavegacion(
  route: DrivingRoute | null,
  pos: RoutePoint | null
): NavegacionActual | null {
  if (!route || !route.steps?.length || !pos) return null;
  const puntos = route.points;
  if (puntos.length < 2) return null;
  const acum = acumuladasRuta(puntos);
  const mi = metrosEnRuta(puntos, acum, pos);
  const marcados = route.steps
    .filter((p) => p.location != null)
    .map((p) => ({ ...p, enRuta: metrosEnRuta(puntos, acum, p.location) }));
  if (!marcados.length) return null;

  let calleActual = '';
  for (const p of marcados) {
    if (p.enRuta <= mi + 30 && p.name) calleActual = p.name;
  }

  const futuros = marcados.filter((p) => p.enRuta > mi + 20);
  const base = futuros[0] || marcados[marcados.length - 1];
  const decorar = (p: (typeof marcados)[number]) => ({ ...p, ...instruccionDe(p) });
  const proxima = decorar(base);
  const restanteM = Math.max(0, base.enRuta - mi);
  const giroCerca = !esSeguirDerecho(base) && restanteM <= 450;
  const modo: NavegacionActual['modo'] =
    base.type === 'arrive' && restanteM < 70 ? 'llegada' : giroCerca ? 'giro' : 'hacia';

  const siguientePaso =
    modo === 'giro'
      ? futuros[1] || null
      : futuros.find((p) => p !== base && !esSeguirDerecho(p)) || null;

  const restanteRutaM = Math.max(0, acum[acum.length - 1] - mi);
  const totalM = acum[acum.length - 1] || 1;
  const restanteMin =
    route.durationSeconds != null
      ? Math.max(1, Math.round((route.durationSeconds * (restanteRutaM / totalM)) / 60))
      : route.durationMinutes;

  return {
    proxima,
    siguiente: siguientePaso ? decorar(siguientePaso) : null,
    restanteM,
    calleActual,
    calleHacia: calleActual || proxima.name || '',
    modo,
    restanteRutaM,
    restanteMin,
  };
}

// ── Iconos SVG (pines y vehículo con rumbo) ──────────────────────────────────

function svgPinConGlifo(color: string, glifo: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="34" height="44">` +
    `<path d="M16 0C7.16 0 0 7.16 0 16c0 11.2 14.4 22.4 15.02 22.9a1.5 1.5 0 0 0 1.96 0C17.6 38.4 32 27.2 32 16 32 7.16 24.84 0 16 0z" fill="${color}"/>` +
    `<circle cx="16" cy="16" r="9" fill="#fff"/>` +
    `<g transform="translate(8, 8)" fill="${color}">${glifo}</g>` +
    `</svg>`
  );
}

/** Pin de domicilio del cliente (recoger) */
export const svgPinDomicilio = (): string =>
  svgPinConGlifo(
    PALETA_VET.naranja,
    '<path d="M3.2 7.8L8 3.6l4.8 4.2v5.2H3.2z"/><rect x="6.6" y="9.4" width="2.8" height="3.6" fill="#fff"/>'
  );

/** Pin de clínica veterinaria (entregar) */
export const svgPinClinica = (): string =>
  svgPinConGlifo(
    PALETA_VET.esmeralda,
    '<rect x="6.8" y="2.6" width="2.4" height="10.8" rx="0.8"/><rect x="2.6" y="6.8" width="10.8" height="2.4" rx="0.8"/>'
  );

/** Vehículo visto desde arriba, orientado al rumbo (0 = norte / arriba). */
export function svgVehiculoRumbo(grados = 0, color = '#0F172A'): string {
  const cuerpo =
    `<ellipse cx="32" cy="90" rx="17" ry="5" fill="#000" opacity="0.28"/>` +
    `<rect x="13" y="28" width="6" height="12" rx="2" fill="#0B1220"/>` +
    `<rect x="45" y="28" width="6" height="12" rx="2" fill="#0B1220"/>` +
    `<rect x="13" y="70" width="6" height="12" rx="2" fill="#0B1220"/>` +
    `<rect x="45" y="70" width="6" height="12" rx="2" fill="#0B1220"/>` +
    `<rect x="18" y="22" width="28" height="66" rx="12" fill="${color}" stroke="#0B1220" stroke-width="2"/>` +
    `<path d="M22 36 L42 36 L39 48 L25 48 Z" fill="#38BDF8" opacity="0.92"/>` +
    `<rect x="22" y="52" width="20" height="18" rx="4" fill="#0B1220"/>` +
    `<path d="M23 54 L41 54 L39 66 L25 66 Z" fill="#38BDF8" opacity="0.82"/>` +
    `<rect x="20" y="22" width="6" height="3" rx="1" fill="#FFFFFF"/>` +
    `<rect x="38" y="22" width="6" height="3" rx="1" fill="#FFFFFF"/>` +
    `<rect x="21" y="86" width="6" height="2" rx="1" fill="#EF4444"/>` +
    `<rect x="37" y="86" width="6" height="2" rx="1" fill="#EF4444"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="100" viewBox="0 0 64 100">` +
    `<g transform="rotate(${grados} 32 50)">${cuerpo}</g></svg>`
  );
}

// ── Hooks de apoyo ───────────────────────────────────────────────────────────

/**
 * Suaviza la posición GPS interpolando de la anterior a la nueva en ~1.2 s
 * (mismo patrón que la app de recolecciones), para que el vehículo no salte.
 */
export function usePosicionSuave(destino: RoutePoint | null): RoutePoint | null {
  const [pos, setPos] = useState<RoutePoint | null>(destino || null);
  const desdeRef = useRef<RoutePoint | null>(destino || null);
  const lat = destino?.lat;
  const lng = destino?.lng;

  useEffect(() => {
    if (lat == null || lng == null) return undefined;
    const nuevo = { lat, lng };
    const desde = desdeRef.current;
    desdeRef.current = nuevo;
    if (!desde || (desde.lat === nuevo.lat && desde.lng === nuevo.lng)) {
      setPos(nuevo);
      return undefined;
    }
    let raf = 0;
    const inicio = performance.now();
    const DURACION = 1200;
    const paso = (t: number) => {
      const f = Math.min(1, (t - inicio) / DURACION);
      const e = f * f * (3 - 2 * f);
      setPos({
        lat: desde.lat + (nuevo.lat - desde.lat) * e,
        lng: desde.lng + (nuevo.lng - desde.lng) * e,
      });
      if (f < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [lat, lng]);

  return pos;
}

/**
 * Mantiene la pantalla encendida mientras el chofer está en servicio
 * (Wake Lock del navegador/WebView; en nativo el GPS sigue con el servicio
 * en segundo plano aunque la pantalla se apague).
 */
export function useWakeLock(activo: boolean): boolean {
  const [tomado, setTomado] = useState(false);
  const soportado =
    typeof navigator !== 'undefined' && typeof document !== 'undefined' && 'wakeLock' in navigator;

  useEffect(() => {
    if (!activo || !soportado) {
      setTomado(false);
      return undefined;
    }
    let vigente = true;
    let senal: WakeLockSentinel | null = null;
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const s = await navigator.wakeLock.request('screen');
        if (!vigente) {
          void s.release().catch(() => undefined);
          return;
        }
        senal = s;
        setTomado(true);
        s.addEventListener?.('release', () => setTomado(false));
      } catch {
        setTomado(false);
      }
    };
    void pedir();
    const alVolver = () => {
      if (document.visibilityState === 'visible') void pedir();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      vigente = false;
      document.removeEventListener('visibilitychange', alVolver);
      try {
        void senal?.release();
      } catch {
        // ya liberado
      }
      setTomado(false);
    };
  }, [activo, soportado]);

  return tomado;
}

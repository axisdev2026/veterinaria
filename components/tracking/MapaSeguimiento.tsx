'use client';

import React from 'react';
import MapaBase from '@/components/mapa/MapaBase';
import { Linea, MarcadorSvg } from '@/components/mapa/PiezasMapa';
import { AjustarVista, SeguirVehiculo } from '@/components/mapa/GanchosMapa';
import {
  PALETA_VET,
  svgPinClinica,
  svgPinDomicilio,
  svgVehiculoRumbo,
} from '@/lib/operations/tracking';
import type { DrivingRoute, RoutePoint } from '@/lib/operations/route';
import BurbujaEta from './BurbujaEta';

export interface MapaSeguimientoProps {
  /** Origen del traslado (se dibuja como pin de domicilio si es recogida) */
  domicilio?: RoutePoint | null;
  clinica?: RoutePoint | null;
  /** Punto al que se dirige el vehículo ahora */
  destino?: RoutePoint | null;
  /** Ruta calculada (real OSRM con glow, o punteada de respaldo) */
  ruta?: DrivingRoute | null;
  posicion?: RoutePoint | null;
  rumbo?: number | null;
  senalPerdida?: boolean;
  /** Texto de la burbuja sobre el vehículo, p. ej. "8 min" */
  etaTexto?: string | null;
  /** Auto-seguimiento del vehículo */
  seguir?: boolean;
  seguirKey?: number;
  /** Clave para reencuadrar la vista (cambia al cambiar de traslado) */
  vistaClave: string;
  className?: string;
  opciones?: google.maps.MapOptions;
  children?: React.ReactNode;
  onLoad?: (map: google.maps.Map) => void;
  onUnmount?: (map: google.maps.Map) => void;
}

/**
 * Mapa de seguimiento en vivo (cliente y admin), adaptado del patrón de
 * recolecciones: ruta protagonista con glow o línea punteada de respaldo,
 * pines de domicilio/clínica, vehículo orientado al rumbo y burbuja de ETA.
 * Con señal perdida (>60 s) el vehículo se atenúa en su última posición real.
 * Nunca se simula movimiento.
 */
export default function MapaSeguimiento({
  domicilio,
  clinica,
  destino,
  ruta,
  posicion,
  rumbo = 0,
  senalPerdida = false,
  etaTexto,
  seguir = true,
  seguirKey = 0,
  vistaClave,
  className,
  opciones,
  children,
  onLoad,
  onUnmount,
}: MapaSeguimientoProps) {
  const centro = posicion || destino || domicilio || clinica || { lat: 19.3824, lng: -99.1762 };
  const opcionesMemo = React.useMemo<google.maps.MapOptions>(
    () => ({
      zoomControl: false,
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      ...opciones,
    }),
    [opciones]
  );

  const puntosEncuadre: Array<RoutePoint | null | undefined> = ruta?.points?.length
    ? ruta.points
    : [domicilio, clinica, posicion];

  const rutaReal = ruta?.source === 'osrm';

  return (
    <MapaBase
      centro={centro}
      zoom={14}
      className={className}
      style={{ width: '100%', height: '100%', minHeight: '220px', borderRadius: 0 }}
      opciones={opcionesMemo}
      onLoad={onLoad}
      onUnmount={onUnmount}
    >
      <>
        <AjustarVista puntos={puntosEncuadre} clave={vistaClave} zoomMax={15} />
        <SeguirVehiculo activo={seguir} posicion={posicion || null} seguirKey={seguirKey} zoomMin={14} />

        {ruta && ruta.points.length >= 2 && rutaReal && (
          <>
            <Linea puntos={ruta.points} color="#0EA5E9" grosor={14} opacidad={0.18} zIndex={2} />
            <Linea
              puntos={ruta.points}
              color="#0284C7"
              grosor={7}
              opacidad={senalPerdida ? 0.45 : 1}
              zIndex={3}
            />
          </>
        )}
        {ruta && ruta.points.length >= 2 && !rutaReal && (
          <Linea puntos={ruta.points} color="#0284C7" grosor={6} opacidad={0.75} punteada zIndex={3} />
        )}

        {domicilio && (
          <MarcadorSvg
            posicion={domicilio}
            svg={svgPinDomicilio()}
            ancho={34}
            alto={44}
            anclaX={17}
            anclaY={44}
            titulo="Domicilio del cliente"
            zIndex={4}
          />
        )}
        {clinica && (
          <MarcadorSvg
            posicion={clinica}
            svg={svgPinClinica()}
            ancho={34}
            alto={44}
            anclaX={17}
            anclaY={44}
            titulo="Clínica veterinaria"
            zIndex={4}
          />
        )}
        {posicion && (
          <>
            <MarcadorSvg
              posicion={posicion}
              svg={svgVehiculoRumbo(rumbo ?? 0, senalPerdida ? '#64748B' : PALETA_VET.slate)}
              ancho={46}
              alto={72}
              anclaX={23}
              anclaY={44}
              titulo="Chofer"
              opacidad={senalPerdida ? 0.45 : 1}
              zIndex={6}
            />
            {etaTexto && !senalPerdida && <BurbujaEta posicion={posicion} texto={etaTexto} />}
          </>
        )}
        {children}
      </>
    </MapaBase>
  );
}

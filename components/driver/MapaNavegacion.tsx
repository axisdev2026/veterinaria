'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGoogleMap } from '@react-google-maps/api';
import MapaBase from '@/components/mapa/MapaBase';
import { Linea, MarcadorSvg } from '@/components/mapa/PiezasMapa';
import { InteraccionMapa } from '@/components/mapa/GanchosMapa';
import {
  calcularNavegacion,
  distanciaFueraRuta,
  distanciaMetros,
  formatearDistanciaManiobra,
  rumboEntre,
  svgPinClinica,
  svgPinDomicilio,
  svgVehiculoRumbo,
  usePosicionSuave,
} from '@/lib/operations/tracking';
import {
  fetchDrivingRoute,
  movedKm,
  type DrivingRoute,
  type RoutePoint,
} from '@/lib/operations/route';
import { openExternalUrl } from '@/lib/native/device';
import {
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Loader2,
  LocateFixed,
  MessageCircle,
  Navigation2,
  Phone,
  RotateCw,
  Route as RouteIcon,
  TriangleAlert,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export interface MapaNavegacionProps {
  posicionGps: RoutePoint | null;
  rumboGps?: number | null;
  destino: RoutePoint;
  tipoDestino: 'pickup' | 'dropoff';
  etiquetaDestino?: string;
  titulo: string;
  direccion: string;
  onClose: () => void;
  onLlegada?: () => void;
  llegadaLabel?: string;
  onChat?: () => void;
  mensajesNoLeidos?: number;
  telefono?: string | null;
  whatsapp?: string | null;
  gpsError?: string | null;
  muted?: boolean;
  onToggleMuted?: () => void;
}

const TILT_MANEJO = 62;
const VOZ_OK = typeof window !== 'undefined' && 'speechSynthesis' in window;

function iconoDe(icono: string) {
  switch (icono) {
    case 'flag':
      return Flag;
    case 'roundabout':
      return RotateCw;
    case 'uturn':
      return Undo2;
    case 'left':
    case 'sharp-left':
      return CornerUpLeft;
    case 'right':
    case 'sharp-right':
      return CornerUpRight;
    case 'slight-left':
      return ArrowUpLeft;
    case 'slight-right':
      return ArrowUpRight;
    default:
      return ArrowUp;
  }
}

function FlechaRecta() {
  return (
    <svg viewBox="0 0 48 64" className="w-12 h-[4rem] text-white" aria-hidden>
      <path fill="currentColor" d="M24 2l16 20h-9v16H17V22H8L24 2z" />
      <circle cx="24" cy="46" r="2.3" fill="currentColor" />
      <circle cx="24" cy="54" r="2.3" fill="currentColor" opacity="0.65" />
      <circle cx="24" cy="62" r="2.3" fill="currentColor" opacity="0.35" />
    </svg>
  );
}

function formatearHora(fecha: Date): string {
  let h = fecha.getHours();
  const min = String(fecha.getMinutes()).padStart(2, '0');
  const ap = h >= 12 ? 'p.m.' : 'a.m.';
  h = h % 12 || 12;
  return `${h}:${min} ${ap}`;
}

function puntoAdelante(lat: number, lng: number, grados: number, metros: number) {
  const rad = ((grados || 0) * Math.PI) / 180;
  return {
    lat: lat + (Math.cos(rad) * metros) / 111320,
    lng: lng + (Math.sin(rad) * metros) / (111320 * Math.cos((lat * Math.PI) / 180)),
  };
}

/** Cámara de navegación 3D con el vehículo en el tercio inferior. */
function CamaraNave({
  activa,
  posicion,
  rumbo,
  headingActivo,
  onInteractuar,
}: {
  activa: boolean;
  posicion: RoutePoint | null;
  rumbo: number;
  headingActivo: boolean;
  onInteractuar: () => void;
}) {
  const map = useGoogleMap();
  const dedoRef = useRef(false);
  const cbRef = useRef(onInteractuar);
  cbRef.current = onInteractuar;

  useEffect(() => {
    if (!map) return undefined;
    const div = map.getDiv();
    const abajo = () => {
      dedoRef.current = true;
    };
    const arriba = () => {
      dedoRef.current = false;
    };
    div.addEventListener('pointerdown', abajo, { capture: true });
    div.addEventListener('pointerup', arriba, { capture: true });
    div.addEventListener('pointercancel', arriba, { capture: true });
    div.addEventListener('touchstart', abajo, { passive: true, capture: true });
    div.addEventListener('touchend', arriba, { passive: true, capture: true });
    div.addEventListener('touchcancel', arriba, { passive: true, capture: true });
    const drag = map.addListener('dragstart', () => cbRef.current());
    return () => {
      div.removeEventListener('pointerdown', abajo, { capture: true });
      div.removeEventListener('pointerup', arriba, { capture: true });
      div.removeEventListener('pointercancel', arriba, { capture: true });
      div.removeEventListener('touchstart', abajo, { capture: true });
      div.removeEventListener('touchend', arriba, { capture: true });
      div.removeEventListener('touchcancel', arriba, { capture: true });
      window.google.maps.event.removeListener(drag);
    };
  }, [map]);

  useEffect(() => {
    if (!map || !activa || !posicion) return;
    if (dedoRef.current || document.hidden) return;
    const zoom = headingActivo ? 18 : 16;
    const adelante = headingActivo
      ? puntoAdelante(posicion.lat, posicion.lng, rumbo, 55)
      : posicion;
    map.moveCamera({
      center: adelante,
      zoom,
      heading: headingActivo ? rumbo : 0,
      tilt: headingActivo ? TILT_MANEJO : 0,
    });
  }, [map, activa, posicion?.lat, posicion?.lng, rumbo, headingActivo]);

  return null;
}

/** Encuadra toda la ruta en planta cuando el chofer pulsa "Ruta". */
function VerRutaCompleta({
  puntos,
  clave,
  onListo,
}: {
  puntos: RoutePoint[] | null;
  clave: number;
  onListo: () => void;
}) {
  const map = useGoogleMap();
  const cbRef = useRef(onListo);
  cbRef.current = onListo;

  useEffect(() => {
    if (!map || !clave || !puntos || puntos.length < 2 || !window.google?.maps) return;
    const limites = new window.google.maps.LatLngBounds();
    puntos.forEach((p) => limites.extend(p));
    try {
      map.setHeading(0);
      map.setTilt(0);
    } catch {
      // mapa sin soporte vectorial
    }
    map.fitBounds(limites, 70);
    cbRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return null;
}

export default function MapaNavegacion({
  posicionGps,
  rumboGps = null,
  destino,
  tipoDestino,
  etiquetaDestino,
  titulo,
  direccion,
  onClose,
  onLlegada,
  llegadaLabel = 'He llegado',
  onChat,
  mensajesNoLeidos = 0,
  telefono,
  whatsapp,
  gpsError = null,
  muted = false,
  onToggleMuted,
}: MapaNavegacionProps) {
  const [drive, setDrive] = useState<DrivingRoute | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorRuta, setErrorRuta] = useState<string | null>(null);
  const [seguir, setSeguir] = useState(true);
  const [rumbo, setRumbo] = useState(0);
  const [headingActivo, setHeadingActivo] = useState(false);
  const [encuadreClave, setEncuadreClave] = useState(0);
  const [forzarRecalculo, setForzarRecalculo] = useState(0);
  const [anunciados] = useState(() => new Set<string>());
  const inicioAnunciadoRef = useRef(false);
  const fueraRutaRef = useRef(false);
  const prevPosRef = useRef<RoutePoint | null>(null);
  const metaRef = useRef<{ key: string; origin: RoutePoint | null; at: number }>({
    key: '',
    origin: null,
    at: 0,
  });
  const reqIdRef = useRef(0);
  const mapRef = useRef<google.maps.Map | null>(null);

  const origen = posicionGps;
  const posSuave = usePosicionSuave(origen);

  // Rumbo: GPS si viene con dirección; si no, entre posiciones consecutivas.
  useEffect(() => {
    if (!origen) return;
    const prev = prevPosRef.current;
    prevPosRef.current = origen;
    if (typeof rumboGps === 'number' && Number.isFinite(rumboGps)) {
      setRumbo(Math.round(rumboGps / 10) * 10 % 360);
      return;
    }
    if (!prev) return;
    if (distanciaMetros(prev, origen) < 3) return;
    setRumbo(Math.round(rumboEntre(prev, origen) / 15) * 15 % 360);
  }, [origen?.lat, origen?.lng, rumboGps]); // eslint-disable-line react-hooks/exhaustive-deps

  // Detectar si el mapa soporta heading/tilt (mapa vectorial).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    try {
      map.setHeading(90);
      const ok = Math.abs((map.getHeading() || 0) - 90) < 1;
      map.setHeading(0);
      map.setTilt(0);
      setHeadingActivo(ok);
    } catch {
      setHeadingActivo(false);
    }
  }, []);

  // Ruta con maniobras (OSRM): recalcula cada 15 s o al avanzar ~140 m.
  useEffect(() => {
    if (!origen) return undefined;
    const key = `${destino.lat.toFixed(5)},${destino.lng.toFixed(5)}:${forzarRecalculo}`;
    const now = Date.now();
    const meta = metaRef.current;
    const moved = meta.origin ? movedKm(meta.origin, origen) : Infinity;
    if (meta.key === key && now - meta.at < 15000 && moved < 0.14) return undefined;
    metaRef.current = { key, origin: origen, at: now };
    const reqId = ++reqIdRef.current;
    setCargando(true);
    setErrorRuta(null);
    void fetchDrivingRoute(origen, destino)
      .then((result) => {
        if (reqId !== reqIdRef.current) return;
        if (result) {
          setDrive(result);
          setErrorRuta(null);
        } else {
          setErrorRuta('No se pudo calcular la ruta.');
        }
        setCargando(false);
      })
      .catch(() => {
        if (reqId === reqIdRef.current) {
          setErrorRuta('No se pudo calcular la ruta.');
          setCargando(false);
        }
      });
    return undefined;
  }, [origen?.lat, origen?.lng, destino.lat, destino.lng, forzarRecalculo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bloquea el scroll de fondo mientras el mapa ocupa la pantalla.
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  const navegacion = useMemo(
    () => calcularNavegacion(drive, posSuave),
    [drive, posSuave?.lat, posSuave?.lng] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const rutaPuntos = drive?.points ?? null;
  const rutaReal = drive?.source === 'osrm';

  // Voz es-MX: avisos de maniobra a 400 m y 100 m, llegada y recálculo.
  const decir = useCallback(
    (texto: string) => {
      if (muted || !VOZ_OK) return;
      try {
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = 'es-MX';
        const voz = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('es'));
        if (voz) u.voice = voz;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      } catch {
        // sin voz disponible
      }
    },
    [muted]
  );

  useEffect(
    () => () => {
      if (VOZ_OK) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ya cerrado
        }
      }
    },
    []
  );

  useEffect(() => {
    if (muted && VOZ_OK) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // nada
      }
    }
  }, [muted]);

  useEffect(() => {
    if (!drive?.steps?.length || inicioAnunciadoRef.current) return;
    inicioAnunciadoRef.current = true;
    decir('Ruta calculada. Iniciando navegación.');
  }, [drive?.steps?.length, decir]);

  useEffect(() => {
    if (!navegacion?.proxima) return;
    const { proxima: paso, restanteM } = navegacion;
    if (paso.type === 'arrive') {
      if (!anunciados.has('llegada')) {
        anunciados.add('llegada');
        decir('Llegaste a tu destino');
      }
      return;
    }
    const clave = `${paso.location.lat.toFixed(5)}-${paso.location.lng.toFixed(5)}`;
    for (const umbral of [400, 100]) {
      const k = `${clave}-${umbral}`;
      if (restanteM <= umbral && restanteM > umbral - 90 && !anunciados.has(k)) {
        anunciados.add(k);
        decir(`En ${umbral} metros, ${paso.texto.toLowerCase()}${paso.name ? ` en ${paso.name}` : ''}`);
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navegacion?.proxima, navegacion?.restanteM, decir]);

  // Fuera de ruta > 60 m: aviso y recálculo.
  useEffect(() => {
    if (!rutaPuntos || !origen) return;
    const fuera = distanciaFueraRuta(rutaPuntos, origen) > 60;
    if (fuera && !fueraRutaRef.current) {
      fueraRutaRef.current = true;
      decir('Te saliste de la ruta. Recalculando.');
      setForzarRecalculo((n) => n + 1);
    } else if (!fuera) {
      fueraRutaRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rutaPuntos, origen?.lat, origen?.lng, decir]);

  const kmRestantes = navegacion ? navegacion.restanteRutaM / 1000 : drive ? drive.distanceKm : null;
  const minRestantes = navegacion?.restanteMin ?? drive?.durationMinutes ?? null;
  const textoDistancia =
    kmRestantes == null
      ? null
      : kmRestantes >= 1
      ? `${kmRestantes.toFixed(1)} km`
      : `${Math.max(30, Math.round((kmRestantes * 1000) / 10) * 10)} m`;
  const horaLlegada = minRestantes ? formatearHora(new Date(Date.now() + minRestantes * 60000)) : null;

  const proxima = navegacion?.proxima;
  const IconoProx = proxima ? iconoDe(proxima.icono) : ArrowUp;
  const modo = navegacion?.modo || 'hacia';
  const gpsSinSenal = !origen;
  const whatsappDigits = (whatsapp || '').replace(/\D/g, '');
  const tieneAcciones = !!(onLlegada || onChat || telefono || whatsappDigits);

  const abrirWhatsApp = () => {
    const digits = (whatsapp || '').replace(/\D/g, '');
    if (!digits) return;
    void openExternalUrl(`https://wa.me/${digits}`);
  };

  const centroInicial = origen || destino;

  const opcionesMapa = useMemo<google.maps.MapOptions>(
    () => ({
      zoomControl: false,
      disableDefaultUI: true,
      draggable: true,
      scrollwheel: true,
      gestureHandling: 'greedy',
      tiltInteractionEnabled: true,
      headingInteractionEnabled: true,
    }),
    []
  );

  const calleBanner = navegacion?.calleHacia || direccion || titulo || 'tu destino';

  return (
    <div className="fixed inset-0 z-[95] h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-[#e8eaed] select-none">
      <MapaBase
        centro={centroInicial}
        zoom={17}
        className="w-full h-full"
        style={{ width: '100%', height: '100%', minHeight: '100%', borderRadius: 0 }}
        opciones={opcionesMapa}
        onLoad={(map) => {
          mapRef.current = map;
        }}
        onUnmount={() => {
          mapRef.current = null;
        }}
      >
        <>
          <CamaraNave
            activa={seguir}
            posicion={posSuave}
            rumbo={rumbo}
            headingActivo={headingActivo}
            onInteractuar={() => setSeguir(false)}
          />
          <InteraccionMapa onDrag={() => setSeguir(false)} />
          <VerRutaCompleta
            puntos={rutaPuntos}
            clave={encuadreClave}
            onListo={() => setSeguir(true)}
          />

          {rutaPuntos && rutaReal && (
            <>
              <Linea puntos={rutaPuntos} color="#1D4ED8" grosor={14} opacidad={0.25} zIndex={2} />
              <Linea puntos={rutaPuntos} color="#2563EB" grosor={8} opacidad={1} zIndex={3} />
            </>
          )}
          {rutaPuntos && !rutaReal && (
            <Linea puntos={rutaPuntos} color="#2563EB" grosor={7} opacidad={0.8} punteada zIndex={3} />
          )}

          <MarcadorSvg
            posicion={destino}
            svg={tipoDestino === 'pickup' ? svgPinDomicilio() : svgPinClinica()}
            ancho={34}
            alto={44}
            anclaX={17}
            anclaY={44}
            titulo={titulo}
            zIndex={4}
          />
          {posSuave && (
            <MarcadorSvg
              posicion={posSuave}
              svg={svgVehiculoRumbo(headingActivo ? 0 : rumbo, '#0F172A')}
              ancho={54}
              alto={84}
              anclaX={27}
              anclaY={52}
              titulo="Tú"
              zIndex={6}
              onClick={() => setSeguir(true)}
            />
          )}
        </>
      </MapaBase>

      {/* Banner de maniobra */}
      <div className="absolute top-0 inset-x-0 z-10 flex justify-center pointer-events-none">
        <div className="pointer-events-auto w-full sm:max-w-[460px] sm:pt-3 sm:px-3">
          <div
            className="bg-[#0f172a] text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] rounded-b-[26px] sm:rounded-[26px] px-4 pb-4 flex items-center gap-3 min-h-[92px]"
            style={{ paddingTop: 'max(0.85rem, env(safe-area-inset-top))' }}
            role="status"
            aria-live="polite"
          >
            <div className="w-14 shrink-0 flex items-center justify-center">
              {modo === 'hacia' || !proxima ? (
                <FlechaRecta />
              ) : (
                <IconoProx className="w-12 h-12" strokeWidth={2.25} />
              )}
            </div>
            <div className="min-w-0 flex-1 py-1">
              {modo === 'giro' && proxima ? (
                <>
                  <p className="text-3xl font-black leading-none tracking-tight">
                    {navegacion && navegacion.restanteM < 25
                      ? 'Ahora'
                      : formatearDistanciaManiobra(navegacion?.restanteM ?? 0)}
                  </p>
                  <p className="text-base font-bold leading-tight mt-1 line-clamp-2">
                    {proxima.texto}
                    {proxima.name ? ` en ${proxima.name}` : ''}
                  </p>
                </>
              ) : modo === 'llegada' ? (
                <>
                  <p className="text-3xl font-black leading-none tracking-tight">Llegaste</p>
                  <p className="text-sm font-bold text-emerald-300 mt-1 line-clamp-2">
                    {titulo || direccion}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-bold text-white/70">Continúa por</p>
                  <p className="text-xl font-black leading-tight line-clamp-1">{calleBanner}</p>
                  {navegacion && (
                    <p className="text-xs font-semibold text-white/70 mt-0.5">
                      Luego {navegacion.siguiente?.texto?.toLowerCase() || 'sigue la ruta'}
                      {navegacion.siguiente?.name ? ` en ${navegacion.siguiente.name}` : ''}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20"
                title="Salir de la navegación"
              >
                <X className="w-4 h-4" />
              </button>
              {onToggleMuted && (
                <button
                  type="button"
                  onClick={onToggleMuted}
                  className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20"
                  title={muted ? 'Activar voz' : 'Silenciar voz'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Avisos de ruta / GPS */}
      <div className="absolute top-[124px] inset-x-0 z-10 flex flex-col items-center gap-2 px-4 pointer-events-none">
        {cargando && (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-wide bg-white/95 text-slate-700 shadow-lg">
            <Loader2 className="w-3 h-3 animate-spin" /> Calculando ruta...
          </span>
        )}
        {errorRuta && (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-wide bg-amber-50 text-amber-800 border border-amber-200 shadow-lg">
            <TriangleAlert className="w-3 h-3" /> {errorRuta} Usando ruta estimada
          </span>
        )}
        {gpsSinSenal && (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-wide bg-amber-50 text-amber-800 border border-amber-200 shadow-lg">
            <TriangleAlert className="w-3 h-3" /> {gpsError || 'Buscando señal GPS...'}
          </span>
        )}
      </div>

      {/* Botones flotantes derecha */}
      <div className="absolute right-3 bottom-[132px] z-10 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setSeguir(true);
            setEncuadreClave(0);
          }}
          className={`w-11 h-11 rounded-2xl shadow-xl flex items-center justify-center border ${
            seguir ? 'bg-slate-950 text-white border-slate-800' : 'bg-white text-slate-800 border-slate-200'
          }`}
          title="Recentrar en mi vehículo"
        >
          <LocateFixed className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setSeguir(false);
            setEncuadreClave((n) => n + 1);
          }}
          className="w-11 h-11 rounded-2xl shadow-xl bg-white text-slate-800 border border-slate-200 flex items-center justify-center"
          title="Ver toda la ruta"
        >
          <RouteIcon className="w-5 h-5" />
        </button>
        {onChat && (
          <button
            type="button"
            onClick={onChat}
            className="relative w-11 h-11 rounded-2xl shadow-xl bg-white text-slate-800 border border-slate-200 flex items-center justify-center"
            title="Mensaje al cliente"
          >
            <MessageCircle className="w-5 h-5" />
            {mensajesNoLeidos > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center px-1 shadow">
                {mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Tarjeta inferior */}
      <div
        className="absolute bottom-0 inset-x-0 z-10 p-3 pointer-events-none"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto w-full sm:max-w-[460px] mx-auto bg-white rounded-[26px] shadow-2xl border border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-950 text-white flex items-center justify-center shrink-0">
              {tipoDestino === 'pickup' ? (
                <Navigation2 className="w-5 h-5" />
              ) : (
                <Flag className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                {etiquetaDestino ||
                  (tipoDestino === 'pickup' ? 'Recoger en domicilio' : 'Entregar en clínica')}
              </p>
              <p className="text-xs font-black text-slate-900 truncate">{titulo || direccion}</p>
              {direccion && direccion !== titulo && (
                <p className="text-[10px] font-bold text-slate-500 truncate">{direccion}</p>
              )}
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-black leading-none">
                {minRestantes != null ? `${minRestantes} min` : '—'}
              </p>
              <p className="text-[10px] font-black text-slate-500 mt-0.5">
                {textoDistancia || ''}
                {horaLlegada ? ` · ${horaLlegada}` : ''}
              </p>
            </div>
          </div>

          {tieneAcciones ? (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {onLlegada && (
              <button
                type="button"
                onClick={onLlegada}
                className="rounded-2xl bg-emerald-600 text-white py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[9px] font-black leading-tight hover:bg-emerald-500"
              >
                <Flag className="w-4 h-4 shrink-0" />
                <span className="line-clamp-2 text-center">{llegadaLabel}</span>
              </button>
            )}
            {onChat && (
              <button
                type="button"
                onClick={onChat}
                className="relative rounded-2xl bg-slate-950 text-white py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[9px] font-black leading-tight hover:bg-slate-800"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Mensaje</span>
                {mensajesNoLeidos > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center px-1 shadow">
                    {mensajesNoLeidos > 9 ? '9+' : mensajesNoLeidos}
                  </span>
                )}
              </button>
            )}
            {telefono && (
              <a
                href={`tel:${telefono}`}
                className="rounded-2xl bg-white border-2 border-slate-200 text-slate-800 py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[9px] font-black leading-tight hover:bg-slate-50"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>Llamar</span>
              </a>
            )}
            {whatsappDigits.length > 0 && (
              <button
                type="button"
                onClick={abrirWhatsApp}
                className="rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-emerald-700 py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[9px] font-black leading-tight hover:bg-emerald-100"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </button>
            )}
          </div>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="mt-3 w-full rounded-2xl border-2 border-slate-200 bg-white text-slate-700 py-3 text-xs font-black hover:bg-slate-50"
            >
              Cerrar navegación
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

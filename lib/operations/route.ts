import { estimatedDrivingKm, haversineDistanceKm } from './homeVisit';

export interface RoutePoint {
  lat: number;
  lng: number;
}

/** Maniobra de OSRM (paso a paso para la navegación tipo Uber). */
export interface RouteStep {
  name: string;
  /** Tipo de maniobra: turn, depart, arrive, roundabout, merge, fork, etc. */
  type: string;
  /** Modificador: left, right, slight left, straight, uturn... */
  modifier: string;
  location: RoutePoint;
  distanceMeters: number;
}

export interface DrivingRoute {
  points: RoutePoint[];
  distanceKm: number;
  durationMinutes: number;
  source: 'osrm' | 'estimate';
  durationSeconds?: number;
  distanceMeters?: number;
  steps?: RouteStep[];
}

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

function isValidPoint(point: Partial<RoutePoint> | null | undefined): point is RoutePoint {
  return (
    point != null &&
    typeof point.lat === 'number' &&
    Number.isFinite(point.lat) &&
    typeof point.lng === 'number' &&
    Number.isFinite(point.lng)
  );
}

function fallbackRoute(origin: RoutePoint, destination: RoutePoint): DrivingRoute {
  const km = estimatedDrivingKm(origin, destination) ?? 0;
  const durationMinutes = Math.max(1, Math.round((km / 24) * 60));
  return {
    points: [origin, destination],
    distanceKm: km,
    durationMinutes,
    source: 'estimate',
    durationSeconds: durationMinutes * 60,
    distanceMeters: Math.round(km * 1000),
    steps: [],
  };
}

interface OsrmStep {
  name?: string;
  distance?: number;
  maneuver?: {
    type?: string;
    modifier?: string;
    location?: [number, number];
  };
}

/**
 * Ruta real de manejo con OSRM (geometría para pintar el recorrido, ETA y
 * maniobras paso a paso para la navegación del chofer).
 * Si el servicio no responde, regresa una estimación en línea recta + 30%
 * para que el panel nunca se quede sin distancia ni tiempo.
 */
export async function fetchDrivingRoute(
  origin: Partial<RoutePoint> | null | undefined,
  destination: Partial<RoutePoint> | null | undefined,
  signal?: AbortSignal
): Promise<DrivingRoute | null> {
  if (!isValidPoint(origin) || !isValidPoint(destination)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const coords = `${origin.lng.toFixed(6)},${origin.lat.toFixed(6)};${destination.lng.toFixed(6)},${destination.lat.toFixed(6)}`;
    const response = await fetch(
      `${OSRM_BASE}/${coords}?overview=full&geometries=geojson&steps=true&alternatives=false`,
      { signal: controller.signal }
    );
    if (!response.ok) throw new Error('OSRM no disponible');

    const data = (await response.json()) as {
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: [number, number][] };
        legs?: Array<{ steps?: OsrmStep[] }>;
      }>;
    };
    const route = data?.routes?.[0];
    const coordsList = route?.geometry?.coordinates;
    const meters = route?.distance;
    const seconds = route?.duration;

    if (
      !Array.isArray(coordsList) ||
      coordsList.length < 2 ||
      typeof meters !== 'number' ||
      !Number.isFinite(meters)
    ) {
      throw new Error('Ruta vacía');
    }

    const points = coordsList
      .map(([lng, lat]) => ({ lat, lng }))
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));

    const steps: RouteStep[] = [];
    (route?.legs ?? []).forEach((leg) => {
      (leg.steps ?? []).forEach((step) => {
        const loc = step.maneuver?.location;
        if (!loc || loc.length < 2) return;
        const lat = loc[1];
        const lng = loc[0];
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        steps.push({
          name: step.name || '',
          type: step.maneuver?.type || '',
          modifier: step.maneuver?.modifier || '',
          location: { lat, lng },
          distanceMeters:
            typeof step.distance === 'number' && Number.isFinite(step.distance)
              ? step.distance
              : 0,
        });
      });
    });

    const distanceKm = Math.round((meters / 1000 + Number.EPSILON) * 100) / 100;
    const durationMinutes =
      typeof seconds === 'number' && Number.isFinite(seconds)
        ? Math.max(1, Math.round(seconds / 60))
        : Math.max(1, Math.round((distanceKm / 24) * 60));

    return {
      points: points.length >= 2 ? points : [origin, destination],
      distanceKm,
      durationMinutes,
      source: 'osrm',
      durationSeconds:
        typeof seconds === 'number' && Number.isFinite(seconds) ? seconds : durationMinutes * 60,
      distanceMeters: meters,
      steps,
    };
  } catch {
    if (signal?.aborted) return null;
    return fallbackRoute(origin, destination);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function formatRouteEta(route: DrivingRoute | null): string {
  if (!route) return '';
  const mins = route.durationMinutes;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

export function formatRouteDistance(km: number | null | undefined): string {
  if (km == null || !Number.isFinite(km)) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

/** Distancia recorrida entre dos puntos (km) para decidir cuándo recalcular la ruta. */
export function movedKm(a: RoutePoint | null | undefined, b: RoutePoint | null | undefined): number {
  return haversineDistanceKm(a?.lat, a?.lng, b?.lat, b?.lng) ?? 0;
}

export function isGpsStale(iso: string | null | undefined, thresholdMs = 90_000): boolean {
  if (!iso) return true;
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return true;
  return Date.now() - t > thresholdMs;
}

export function gpsAgeLabel(iso: string | null | undefined): string {
  if (!iso) return 'Sin señal GPS';
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return 'Sin señal GPS';
  const seconds = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (seconds < 10) return 'Señal en vivo';
  if (seconds < 60) return `Hace ${seconds} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  return `Hace ${hours} h`;
}

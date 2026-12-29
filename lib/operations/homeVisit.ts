/**
 * Cálculo compartido del cargo por visita a domicilio, con el mismo modelo
 * tipo BOXEE (`TarifaRecoleccion` / `motorRecoleccion.js`):
 *
 * - Modo `fixed` (fijo): un solo precio por visita (`home_visit_fee`).
 * - Modo `distance` (distancia): precio base o "banderazo" (`home_visit_fee`)
 *   que ya incluye `home_visit_km_included` km, más `home_visit_per_km` por cada
 *   kilómetro extra. Los km extra se cobran de uno en uno (redondeo hacia
 *   arriba / ceil). Tope opcional `home_visit_cap` (0 = sin tope).
 *
 * La distancia es la ruta real de manejo según OSRM público
 * (`router.project-osrm.org`). Si OSRM no responde, se usa la distancia en
 * línea recta + 30% de margen urbano, igual que BOXEE.
 *
 * La misma fórmula vive en SQL (`home_visit_calc`) para que el servidor
 * recalcule y guarde el cargo real al crear o cambiar una cita.
 */

export type HomeVisitMode = 'fixed' | 'distance';
export type HomeVisitDistanceSource = 'osrm' | 'estimate';

export interface HomeVisitRateConfig {
  home_visit_mode?: HomeVisitMode | string | null;
  home_visit_fee?: number | null;
  home_visit_per_km?: number | null;
  home_visit_km_included?: number | null;
  home_visit_cap?: number | null;
}

export interface HomeVisitCalcResult {
  mode: HomeVisitMode;
  distanceKm: number | null;
  kmIncluded: number;
  extraKm: number;
  baseFee: number;
  perExtraKm: number;
  cap: number;
  capped: boolean;
  fee: number;
  hasRate: boolean;
}

export interface HomeVisitDistanceResult {
  km: number | null;
  source: HomeVisitDistanceSource | null;
  straightKm: number | null;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundKm(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function haversineDistanceKm(
  lat1: number | null | undefined,
  lng1: number | null | undefined,
  lat2: number | null | undefined,
  lng2: number | null | undefined
): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number' ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));
  const km = 6371 * c;
  return roundKm(km);
}

function validPoint(point: { lat?: number | null; lng?: number | null } | null | undefined) {
  return (
    point != null &&
    typeof point.lat === 'number' &&
    typeof point.lng === 'number' &&
    Number.isFinite(point.lat) &&
    Number.isFinite(point.lng)
  );
}

/** Distancia en línea recta + 30% (respaldo urbano de BOXEE). */
export function estimatedDrivingKm(
  origin: { lat?: number | null; lng?: number | null } | null | undefined,
  destination: { lat?: number | null; lng?: number | null } | null | undefined
): number | null {
  const straight = haversineDistanceKm(origin?.lat, origin?.lng, destination?.lat, destination?.lng);
  if (straight === null) return null;
  return roundKm(straight * 1.3);
}

async function fetchOsrmDistanceKm(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<number | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const coords = `${origin.lng.toFixed(6)},${origin.lat.toFixed(6)};${destination.lng.toFixed(6)},${destination.lat.toFixed(6)}`;
    const response = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coords}?overview=false`,
      { signal: controller.signal }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as {
      routes?: Array<{ distance?: number }>;
    };
    const meters = data?.routes?.[0]?.distance;
    if (typeof meters === 'number' && Number.isFinite(meters) && meters >= 0) {
      return roundKm(meters / 1000);
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Distancia real de manejo (OSRM) con respaldo en línea recta + 30%.
 * Nunca lanza error: si el servicio de rutas falla, devuelve la estimación.
 */
export async function drivingDistanceKm(
  origin: { lat?: number | null; lng?: number | null } | null | undefined,
  destination: { lat?: number | null; lng?: number | null } | null | undefined
): Promise<HomeVisitDistanceResult> {
  const straight = haversineDistanceKm(origin?.lat, origin?.lng, destination?.lat, destination?.lng);
  if (straight === null) {
    return { km: null, source: null, straightKm: null };
  }
  if (!validPoint(origin) || !validPoint(destination)) {
    return { km: null, source: null, straightKm: straight };
  }

  const osrm = await fetchOsrmDistanceKm(
    { lat: origin!.lat as number, lng: origin!.lng as number },
    { lat: destination!.lat as number, lng: destination!.lng as number }
  );
  if (osrm !== null) {
    return { km: osrm, source: 'osrm', straightKm: straight };
  }
  return { km: roundKm(straight * 1.3), source: 'estimate', straightKm: straight };
}

export function homeVisitModeOf(config: HomeVisitRateConfig | null | undefined): HomeVisitMode {
  return config?.home_visit_mode === 'distance' ? 'distance' : 'fixed';
}

export function calculateHomeVisit(
  config: HomeVisitRateConfig | null | undefined,
  distanceKm: number | null | undefined
): HomeVisitCalcResult {
  const mode = homeVisitModeOf(config);
  const baseFee = Math.max(0, Number(config?.home_visit_fee ?? 0) || 0);
  const perExtraKm = Math.max(0, Number(config?.home_visit_per_km ?? 0) || 0);
  const kmIncluded = Math.max(0, Number(config?.home_visit_km_included ?? 5) || 0);
  const cap = Math.max(0, Number(config?.home_visit_cap ?? 0) || 0);

  if (mode === 'fixed') {
    return {
      mode,
      distanceKm: typeof distanceKm === 'number' && Number.isFinite(distanceKm) ? distanceKm : null,
      kmIncluded: 0,
      extraKm: 0,
      baseFee,
      perExtraKm: 0,
      cap: 0,
      capped: false,
      fee: roundMoney(baseFee),
      hasRate: baseFee > 0,
    };
  }

  const hasDistance = typeof distanceKm === 'number' && Number.isFinite(distanceKm);
  const extraKm = hasDistance ? Math.max(0, Math.ceil(distanceKm - kmIncluded)) : 0;
  let amount = hasDistance ? baseFee + extraKm * perExtraKm : baseFee;
  let capped = false;
  if (hasDistance && cap > 0 && amount > cap) {
    amount = cap;
    capped = true;
  }

  return {
    mode,
    distanceKm: hasDistance ? distanceKm : null,
    kmIncluded,
    extraKm,
    baseFee,
    perExtraKm,
    cap,
    capped,
    fee: roundMoney(amount),
    hasRate: baseFee > 0 || perExtraKm > 0,
  };
}

export function homeVisitRateLabel(config: HomeVisitRateConfig | null | undefined): string {
  const mode = homeVisitModeOf(config);
  const base = Math.max(0, Number(config?.home_visit_fee ?? 0) || 0);
  const perKm = Math.max(0, Number(config?.home_visit_per_km ?? 0) || 0);
  if (mode === 'fixed') {
    return base > 0 ? `Precio fijo $${base.toFixed(2)}` : 'Sin cargo configurado';
  }
  const included = Math.max(0, Number(config?.home_visit_km_included ?? 5) || 0);
  const cap = Math.max(0, Number(config?.home_visit_cap ?? 0) || 0);
  if (base <= 0 && perKm <= 0) return 'Sin cargo configurado';
  const parts = [`$${base.toFixed(2)} base (incluye ${included} km)`];
  if (perKm > 0) parts.push(`$${perKm.toFixed(2)} por km extra`);
  if (cap > 0) parts.push(`tope $${cap.toFixed(2)}`);
  return parts.join(' + ');
}

/** IVA aplicado al cargo por domicilio (16%), igual que en create_appointment. */
export const HOME_VISIT_TAX_RATE = 0.16;

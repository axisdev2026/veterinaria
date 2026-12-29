/**
 * Cálculo compartido del cargo por visita a domicilio.
 * Debe coincidir con las funciones SQL home_visit_distance_km y home_visit_calc:
 *   tarifa = cuota fija + (costo por km * distancia en línea recta)
 * La distancia se calcula con la fórmula de Haversine entre la sucursal y el domicilio.
 */

export interface HomeVisitRateConfig {
  home_visit_fee?: number | null;
  home_visit_per_km?: number | null;
}

export interface HomeVisitCalcResult {
  distanceKm: number | null;
  fee: number;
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
  return Math.round(km * 1000) / 1000;
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateHomeVisit(
  config: HomeVisitRateConfig | null | undefined,
  origin: { lat?: number | null; lng?: number | null } | null | undefined,
  destination: { lat?: number | null; lng?: number | null } | null | undefined
): HomeVisitCalcResult {
  const fixedFee = Number(config?.home_visit_fee ?? 0) || 0;
  const perKm = Number(config?.home_visit_per_km ?? 0) || 0;
  const distanceKm = haversineDistanceKm(
    origin?.lat,
    origin?.lng,
    destination?.lat,
    destination?.lng
  );
  const fee = roundMoney(fixedFee + perKm * (distanceKm ?? 0));
  return { distanceKm, fee };
}

export function homeVisitRateLabel(config: HomeVisitRateConfig | null | undefined): string {
  const fixedFee = Number(config?.home_visit_fee ?? 0) || 0;
  const perKm = Number(config?.home_visit_per_km ?? 0) || 0;
  const parts: string[] = [];
  if (fixedFee > 0) parts.push(`cuota fija $${fixedFee.toFixed(2)}`);
  if (perKm > 0) parts.push(`$${perKm.toFixed(2)} por km`);
  if (parts.length === 0) return 'Sin cargo configurado';
  return parts.join(' + ');
}

/** IVA aplicado al cargo por domicilio (16%), igual que en create_appointment. */
export const HOME_VISIT_TAX_RATE = 0.16;

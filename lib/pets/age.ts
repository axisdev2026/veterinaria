/**
 * Utilidades compartidas para edad y fecha de nacimiento de mascotas.
 * La edad se expresa en años y meses; la fecha de nacimiento se guarda en formato ISO (YYYY-MM-DD).
 */

function toLocalISO(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Calcula una fecha de nacimiento aproximada cuando el usuario captura la edad manualmente
 * (años y meses). Usa el día 1 del mes resultante para evitar desbordes de fin de mes.
 */
export function birthDateFromAge(years: number, months: number, baseDate = new Date()): string {
  const safeYears = Math.max(0, Math.floor(Number.isFinite(years) ? years : 0));
  const safeMonths = Math.min(11, Math.max(0, Math.floor(Number.isFinite(months) ? months : 0)));
  const totalMonths = safeYears * 12 + safeMonths;
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - totalMonths, 1);
  return toLocalISO(d);
}

export function monthsBetween(birthDate: string, reference = new Date()): number | null {
  if (!birthDate) return null;
  const parts = birthDate.split('-').map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const birth = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(birth.getTime())) return null;
  let months =
    (reference.getFullYear() - birth.getFullYear()) * 12 +
    (reference.getMonth() - birth.getMonth());
  if (reference.getDate() < birth.getDate()) months -= 1;
  return Math.max(0, months);
}

export function agePartsFromBirthDate(
  birthDate: string | null | undefined,
  reference = new Date()
): { years: number; months: number } | null {
  if (!birthDate) return null;
  const total = monthsBetween(birthDate, reference);
  if (total === null) return null;
  return { years: Math.floor(total / 12), months: total % 12 };
}

export function formatAgeFromParts(years: number, months: number): string {
  if (years <= 0 && months <= 0) return 'Recién nacido (menos de 1 mes)';
  const yearText = years > 0 ? `${years} ${years === 1 ? 'año' : 'años'}` : '';
  const monthText = months > 0 ? `${months} ${months === 1 ? 'mes' : 'meses'}` : '';
  return [yearText, monthText].filter(Boolean).join(' y ');
}

export function formatPetAge(birthDate: string | null | undefined, fallbackYears?: number | null): string {
  const parts = agePartsFromBirthDate(birthDate);
  if (parts) return formatAgeFromParts(parts.years, parts.months);
  if (typeof fallbackYears === 'number' && fallbackYears >= 0) {
    return formatAgeFromParts(Math.floor(fallbackYears), 0);
  }
  return 'Edad no registrada';
}

/** Convierte la fecha ISO de nacimiento en edad en años enteros (compatibilidad con columna age). */
export function ageYearsFromBirthDate(birthDate: string | null | undefined): number | null {
  const parts = agePartsFromBirthDate(birthDate);
  return parts ? parts.years : null;
}

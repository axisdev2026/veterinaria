import estadosMunicipios from './mexico-estados-municipios.json';

export const ESTADOS_MUNICIPIOS = estadosMunicipios as Record<string, string[]>;
export const ESTADOS = Object.keys(ESTADOS_MUNICIPIOS).sort((a, b) =>
  a.localeCompare(b, 'es')
);

export function getMunicipios(estado: string): string[] {
  return [...(ESTADOS_MUNICIPIOS[estado] ?? [])].sort((a, b) => a.localeCompare(b, 'es'));
}

/** Quita acentos, mayúsculas y espacios extra para comparar nombres. */
export function normalizePlaceName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const ESTADO_ALIASES: Record<string, string> = {
  'ciudad de mexico': 'Ciudad de México',
  cdmx: 'Ciudad de México',
  'distrito federal': 'Ciudad de México',
  'estado de mexico': 'México',
  mexico: 'México',
  coahuila: 'Coahuila de Zaragoza',
  'coahuila de zaragoza': 'Coahuila de Zaragoza',
  michoacan: 'Michoacán de Ocampo',
  'michoacan de ocampo': 'Michoacán de Ocampo',
  veracruz: 'Veracruz de Ignacio de la Llave',
  'veracruz de ignacio de la llave': 'Veracruz de Ignacio de la Llave',
  queretaro: 'Querétaro',
  'queretaro de arteaga': 'Querétaro',
};

/** Encuentra el estado del catálogo a partir del nombre que devuelve Google. */
export function findEstadoMatch(value?: string | null): string {
  if (!value) return '';
  const norm = normalizePlaceName(value);
  if (ESTADO_ALIASES[norm]) return ESTADO_ALIASES[norm];
  return ESTADOS.find(estado => normalizePlaceName(estado) === norm) ?? '';
}

/** Encuentra el municipio del catálogo dentro del estado indicado. */
export function findMunicipioMatch(estado: string, value?: string | null): string {
  if (!estado || !value) return '';
  const lista = ESTADOS_MUNICIPIOS[estado] ?? [];

  const candidateNames = [value, cleanMunicipioName(value)];
  for (const candidate of candidateNames) {
    const norm = normalizePlaceName(candidate);
    if (!norm) continue;
    const exact = lista.find(municipio => normalizePlaceName(municipio) === norm);
    if (exact) return exact;
  }

  // Coincidencia flexible para nombres que Google devuelve con variantes
  // (por ejemplo, "San Pedro Garza Garcia" vs "San Pedro Garza García").
  const norm = normalizePlaceName(cleanMunicipioName(value));
  if (norm.length >= 4) {
    const partial = lista.filter(municipio => {
      const munNorm = normalizePlaceName(municipio);
      return munNorm.includes(norm) || norm.includes(munNorm);
    });
    if (partial.length === 1) return partial[0];
  }

  return '';
}

/** Quita prefijos comunes que Google agrega a los municipios. */
export function cleanMunicipioName(value?: string | null): string {
  if (!value) return '';
  return value.replace(/^(municipio de|municipio|delegaci[oó]n de|delegaci[oó]n)\s+/i, '').trim();
}

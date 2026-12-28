export type UserRole = 'admin' | 'manager' | 'vet' | 'groomer' | 'driver' | 'client';

export const USER_ROLES: UserRole[] = ['admin', 'manager', 'vet', 'groomer', 'driver', 'client'];

export const STAFF_ROLES: UserRole[] = ['admin', 'manager', 'vet', 'groomer'];

export const ROLE_HOME: Record<UserRole, string> = {
  admin: '/admin/dashboard',
  manager: '/admin/dashboard',
  vet: '/admin/dashboard',
  groomer: '/admin/dashboard',
  driver: '/driver',
  client: '/client/pets',
};

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as string[]).includes(value);
}

/** Ruta inicial según el rol. Si no hay rol válido, va al onboarding. */
export function getRoleHome(role: string | null | undefined): string {
  return isUserRole(role) ? ROLE_HOME[role] : '/onboarding';
}

/**
 * Valida un parámetro `next` para evitar redirecciones abiertas.
 * Solo permite rutas internas que no sean de auth.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//')) return null;
  if (next.startsWith('/auth')) return null;
  return next;
}

export interface ProfileAccessState {
  role?: string | null;
  onboarding_completed?: boolean | null;
}

/**
 * Un cliente necesita onboarding hasta completarlo. Sin perfil válido
 * también se envía al onboarding. El personal (staff/driver) no lo requiere.
 */
export function needsOnboarding(profile: ProfileAccessState | null | undefined): boolean {
  if (!profile || !isUserRole(profile.role)) return true;
  return profile.role === 'client' && !profile.onboarding_completed;
}

/** Decide a dónde mandar al usuario después de iniciar sesión. */
export function resolvePostAuthPath(
  profile: ProfileAccessState | null | undefined,
  next?: string | null
): string {
  if (needsOnboarding(profile)) return '/onboarding';
  return safeNextPath(next) ?? getRoleHome(profile?.role);
}

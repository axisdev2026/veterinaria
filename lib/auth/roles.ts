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

import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { STAFF_ROLES, getRoleHome, needsOnboarding } from '@/lib/auth/roles';

const PROTECTED_PREFIXES = ['/admin', '/client', '/driver', '/staff', '/onboarding'];

function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function redirectTo(request: NextRequest, pathname: string, search = '') {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const { response, supabase, user } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  // Callback de OAuth: el route handler intercambia el código por sesión.
  if (pathname.startsWith('/auth/callback')) {
    return response;
  }

  if (!user) {
    if (isProtectedPath(pathname)) {
      const next = encodeURIComponent(`${pathname}${search}`);
      return redirectTo(request, '/auth', `?next=${next}`);
    }
    return response;
  }

  // Usuario autenticado: obtener rol y si ya completó onboarding.
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, onboarding_completed')
    .eq('id', user.id)
    .maybeSingle();

  const role = profile?.role ?? null;
  const mustOnboard = needsOnboarding(profile);
  const home = mustOnboard ? '/onboarding' : getRoleHome(role);

  if (pathname === '/auth') {
    return redirectTo(request, home);
  }

  if (mustOnboard) {
    if (isProtectedPath(pathname) && pathname !== '/onboarding') {
      return redirectTo(request, '/onboarding');
    }
    return response;
  }

  // Ya completó onboarding (o es personal): no debe volver al onboarding.
  if (pathname === '/onboarding') {
    return redirectTo(request, home);
  }

  if (pathname.startsWith('/admin') && (!role || !STAFF_ROLES.includes(role))) {
    return redirectTo(request, home);
  }

  // RBAC real por subruta de administración (el menú también se filtra, pero esto protege la URL).
  if (pathname.startsWith('/admin') && role) {
    const managerOnly = ['/admin/branches', '/admin/finances', '/admin/tracking', '/admin/hr', '/admin/services'];
    const clinicalOnly = ['/admin/pets'];
    const adminOnly = ['/admin/promotions', '/admin/whatsapp'];

    if (adminOnly.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && role !== 'admin') {
      return redirectTo(request, home);
    }
    if (
      managerOnly.some((p) => pathname === p || pathname.startsWith(`${p}/`)) &&
      !['admin', 'manager'].includes(role)
    ) {
      return redirectTo(request, home);
    }
    if (
      clinicalOnly.some((p) => pathname === p || pathname.startsWith(`${p}/`)) &&
      !['admin', 'manager', 'vet'].includes(role)
    ) {
      return redirectTo(request, home);
    }
  }

  // Veterinarios y estilistas usan su propio panel; no el dashboard administrativo.
  if (
    (pathname === '/admin' || pathname === '/admin/dashboard' || pathname.startsWith('/admin/dashboard/')) &&
    ['vet', 'groomer'].includes(role ?? '')
  ) {
    return redirectTo(request, '/staff');
  }

  if (pathname.startsWith('/client') && role !== 'client') {
    return redirectTo(request, home);
  }

  if (pathname.startsWith('/driver') && (!role || !['driver', 'admin'].includes(role))) {
    return redirectTo(request, home);
  }

  if (pathname.startsWith('/staff') && (!role || !['vet', 'groomer'].includes(role))) {
    return redirectTo(request, home);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Excluir assets estáticos y archivos de imagen del middleware.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)',
  ],
};

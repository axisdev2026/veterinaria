import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { STAFF_ROLES, getRoleHome } from '@/lib/auth/roles';

const PROTECTED_PREFIXES = ['/admin', '/client', '/driver', '/onboarding'];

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

  // Usuario autenticado: obtener su rol desde profiles.
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  const role = profile?.role ?? null;
  const home = getRoleHome(role);

  if (pathname === '/auth') {
    return redirectTo(request, home === '/onboarding' ? '/onboarding' : home);
  }

  if (pathname.startsWith('/admin')) {
    if (role && !STAFF_ROLES.includes(role)) {
      return redirectTo(request, home);
    }
    if (!role) return redirectTo(request, '/onboarding');
  }

  if (pathname.startsWith('/client')) {
    if (role && role !== 'client') {
      return redirectTo(request, home);
    }
    if (!role) return redirectTo(request, '/onboarding');
  }

  if (pathname.startsWith('/driver')) {
    if (role && !['driver', 'admin'].includes(role)) {
      return redirectTo(request, home);
    }
    if (!role) return redirectTo(request, '/onboarding');
  }

  if (pathname === '/onboarding' && role) {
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

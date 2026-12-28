import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolvePostAuthPath, safeNextPath, type ProfileAccessState } from '@/lib/auth/roles';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const cookieStore = cookies();
  const nextFromCookie = cookieStore.get('oauth_next')?.value;
  const next =
    safeNextPath(searchParams.get('next')) ??
    safeNextPath(nextFromCookie ? decodeURIComponent(nextFromCookie) : null);

  if (!code) {
    return NextResponse.redirect(`${origin}/auth?error=oauth`);
  }

  const supabase = createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/auth?error=oauth`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: ProfileAccessState = { role: null, onboarding_completed: false };

  if (user) {
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('role, onboarding_completed')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.redirect(`${origin}/auth?error=oauth`);
    }

    if (data?.role) {
      profile = {
        role: data.role,
        onboarding_completed: Boolean(data.onboarding_completed),
      };
    } else {
      // Fallback si el trigger de perfiles no está instalado.
      const metadata = (user.user_metadata ?? {}) as Record<string, unknown>;
      const fullName =
        (typeof metadata.full_name === 'string' && metadata.full_name) ||
        (typeof metadata.name === 'string' && metadata.name) ||
        user.email?.split('@')[0] ||
        'Cliente';

      await supabase.from('profiles').insert({
        id: user.id,
        email: user.email,
        full_name: fullName,
        role: 'client',
      });
      profile = { role: 'client', onboarding_completed: false };
    }
  }

  const destination = resolvePostAuthPath(profile, next);
  const response = NextResponse.redirect(`${origin}${destination}`);
  response.cookies.set('oauth_next', '', { path: '/', maxAge: 0 });
  return response;
}

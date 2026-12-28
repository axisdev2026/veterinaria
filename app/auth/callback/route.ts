import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getRoleHome, safeNextPath } from '@/lib/auth/roles';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNextPath(searchParams.get('next'));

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

  let home = '/onboarding';
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    home = getRoleHome(profile?.role);
  }

  return NextResponse.redirect(`${origin}${next ?? home}`);
}

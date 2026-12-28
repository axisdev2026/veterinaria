import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getRoleHome, isUserRole, type UserRole } from '@/lib/auth/roles';

export async function getAuthContext() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, role, full_name, email, onboarding_completed, avatar_url, address, phone, vehicle_model, license_plate, branch_id')
    .eq('id', user.id)
    .maybeSingle();

  return { supabase, user, profile };
}

export async function requireUser() {
  const ctx = await getAuthContext();
  if (!ctx.user) {
    redirect('/auth');
  }
  return { ...ctx, user: ctx.user };
}

export async function requireRole(allowed: UserRole[]) {
  const ctx = await requireUser();
  const role = ctx.profile?.role;

  if (!isUserRole(role)) {
    redirect('/onboarding');
  }

  if (!allowed.includes(role)) {
    redirect(getRoleHome(role));
  }

  return { ...ctx, role };
}

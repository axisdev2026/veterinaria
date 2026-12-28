import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/guards';
import { getRoleHome, needsOnboarding } from '@/lib/auth/roles';

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireUser();

  if (!needsOnboarding(profile)) {
    redirect(getRoleHome(profile?.role));
  }

  return <>{children}</>;
}

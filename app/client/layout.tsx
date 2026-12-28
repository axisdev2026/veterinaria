import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import ClientShell from './ClientShell';

export default async function ClientLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireRole(['client']);

  if (!profile?.onboarding_completed) {
    redirect('/onboarding');
  }

  return <ClientShell>{children}</ClientShell>;
}

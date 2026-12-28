import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import { OperationsProvider } from '@/lib/operations/OperationsContext';
import ClientShell from './ClientShell';

export default async function ClientLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireRole(['client']);

  if (!profile?.onboarding_completed) {
    redirect('/onboarding');
  }

  return (
    <OperationsProvider>
      <ClientShell
        address={profile.address ?? ''}
        fullName={profile.full_name ?? ''}
        avatarUrl={profile.avatar_url ?? null}
      >
        {children}
      </ClientShell>
    </OperationsProvider>
  );
}

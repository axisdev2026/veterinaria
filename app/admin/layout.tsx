import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';
import { STAFF_ROLES } from '@/lib/auth/roles';
import { OperationsProvider } from '@/lib/operations/OperationsContext';
import AdminShell from './AdminShell';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { profile } = await requireRole(STAFF_ROLES);
  return (
    <OperationsProvider>
      <AdminShell
        profile={{
          full_name: profile?.full_name ?? 'Usuario',
          role: profile?.role ?? 'manager',
          email: profile?.email ?? '',
          avatar_url: profile?.avatar_url ?? null,
        }}
      >
        {children}
      </AdminShell>
    </OperationsProvider>
  );
}

import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';
import { STAFF_ROLES } from '@/lib/auth/roles';
import AdminShell from './AdminShell';

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireRole(STAFF_ROLES);
  return <AdminShell>{children}</AdminShell>;
}

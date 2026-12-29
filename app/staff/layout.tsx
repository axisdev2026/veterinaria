import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';
import { OperationsProvider } from '@/lib/operations/OperationsContext';

export default async function StaffLayout({ children }: { children: ReactNode }) {
  await requireRole(['vet', 'groomer']);
  return <OperationsProvider>{children}</OperationsProvider>;
}

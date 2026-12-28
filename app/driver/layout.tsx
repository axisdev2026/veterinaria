import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';
import { OperationsProvider } from '@/lib/operations/OperationsContext';

export default async function DriverLayout({ children }: { children: ReactNode }) {
  await requireRole(['driver', 'admin']);
  return <OperationsProvider>{children}</OperationsProvider>;
}

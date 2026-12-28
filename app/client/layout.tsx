import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';
import ClientShell from './ClientShell';

export default async function ClientLayout({ children }: { children: ReactNode }) {
  await requireRole(['client']);
  return <ClientShell>{children}</ClientShell>;
}

import type { ReactNode } from 'react';
import { requireRole } from '@/lib/auth/guards';

export default async function DriverLayout({ children }: { children: ReactNode }) {
  await requireRole(['driver', 'admin']);
  return <>{children}</>;
}

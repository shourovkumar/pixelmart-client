'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import SiteFooter from './site-footer';
import SiteHeader from './site-header';

interface PublicSiteShellProps {
  children: ReactNode;
}

export default function PublicSiteShell({ children }: PublicSiteShellProps) {
  const pathname = usePathname();

  const isStandalonePage =
    pathname === '/login' || pathname === '/register' || pathname.startsWith('/dashboard');

  if (isStandalonePage) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">{children}</main>

      <SiteFooter />
    </div>
  );
}

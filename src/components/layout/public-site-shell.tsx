import type { ReactNode } from 'react';

import SiteFooter from './site-footer';
import SiteHeader from './site-header';

interface PublicSiteShellProps {
  children: ReactNode;
}

export default function PublicSiteShell({
  children,
}: PublicSiteShellProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex flex-1 flex-col">
        {children}
      </main>

      <SiteFooter />
    </div>
  );
}

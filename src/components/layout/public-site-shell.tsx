import type { ReactNode } from 'react';

import { CartProvider } from '../cart/cart-provider';

import PromotionPopup from './promotion-popup';
import SiteFooter from './site-footer';
import SiteHeader from './site-header';

interface PublicSiteShellProps {
  children: ReactNode;
}

export default function PublicSiteShell({
  children,
}: PublicSiteShellProps) {
  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />

        <main className="flex flex-1 flex-col">
          {children}
        </main>

        <SiteFooter />

        <PromotionPopup />
      </div>
    </CartProvider>
  );
}

import type { Metadata } from 'next';

import CartPage from '../../components/cart/cart-page';

export const metadata: Metadata = {
  title: 'Shopping Cart',
  description: 'Review your selected digital products on PixelMart.',
};

export default function ShoppingCartPage() {
  return <CartPage />;
}

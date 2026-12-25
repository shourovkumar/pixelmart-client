import type { Metadata } from 'next';

import BuyerCheckout from '../../components/checkout/buyer-checkout';

export const metadata: Metadata = {
  title: 'Secure Checkout',
  description:
    'Review your PixelMart digital products and complete secure checkout.',
};

export default function CheckoutPage() {
  return <BuyerCheckout />;
}

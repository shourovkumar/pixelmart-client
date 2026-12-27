import type { Metadata } from 'next';

import PaymentResult from '../../../components/payment/payment-result';

export const metadata: Metadata = {
  title: 'Checkout Cancelled',
  description:
    'Your PixelMart hosted checkout was cancelled or exited.',
};

export default function PaymentCancelledPage() {
  return <PaymentResult result="cancelled" />;
}

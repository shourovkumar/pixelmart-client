import type { Metadata } from 'next';

import PaymentResult from '../../../components/payment/payment-result';

export const metadata: Metadata = {
  title: 'Payment Not Confirmed',
  description:
    'Review your PixelMart order to check the verified payment status.',
};

export default function PaymentFailedPage() {
  return <PaymentResult result="failed" />;
}

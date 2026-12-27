import type { Metadata } from 'next';

import PaymentResult from '../../../components/payment/payment-result';

export const metadata: Metadata = {
  title: 'Payment Response Received',
  description:
    'Your payment gateway returned to PixelMart. Check your order for its verified status.',
};

export default function PaymentSuccessPage() {
  return <PaymentResult result="success" />;
}

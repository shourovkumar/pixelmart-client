import type { Metadata } from 'next';

import DashboardGate from '../../../../../components/dashboard/dashboard-gate';

import BuyerOrderDetails from '../../../../../components/buyer/orders/buyer-order-details';

import BuyerPaymentForm from '../../../../../components/buyer/orders/buyer-payment-form';

export const metadata: Metadata = {
  title: 'Order Details',
  description: 'Review your PixelMart digital product order details.',
};

export default function BuyerOrderDetailsPage() {
  return (
    <DashboardGate requiredRole="buyer">
      <>
        <BuyerOrderDetails />

        <BuyerPaymentForm />
      </>
    </DashboardGate>
  );
}

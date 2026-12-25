import type { Metadata } from 'next';

import DashboardGate from '../../../../../components/dashboard/dashboard-gate';

import BuyerOrderDetails from '../../../../../components/buyer/orders/buyer-order-details';

export const metadata: Metadata = {
  title: 'Order Details',
  description: 'Review your PixelMart digital product order details.',
};

export default function BuyerOrderDetailsPage() {
  return (
    <DashboardGate requiredRole="buyer">
      <BuyerOrderDetails />
    </DashboardGate>
  );
}

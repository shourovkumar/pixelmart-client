import type { Metadata } from 'next';

import DashboardGate from '../../../../components/dashboard/dashboard-gate';

import BuyerOrderHistory from '../../../../components/buyer/orders/buyer-order-history';

export const metadata: Metadata = {
  title: 'My Orders',
  description: 'View and track your PixelMart digital product orders.',
};

export default function BuyerOrdersPage() {
  return (
    <DashboardGate requiredRole="buyer">
      <BuyerOrderHistory />
    </DashboardGate>
  );
}

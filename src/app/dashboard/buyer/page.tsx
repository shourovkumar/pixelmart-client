import DashboardGate from '../../../components/dashboard/dashboard-gate';

import BuyerDashboardOverview from '../../../components/buyer/buyer-dashboard-overview';

export default function BuyerDashboardPage() {
  return (
    <DashboardGate requiredRole="buyer">
      <BuyerDashboardOverview />
    </DashboardGate>
  );
}

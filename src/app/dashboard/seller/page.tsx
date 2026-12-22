import DashboardGate from '../../../components/dashboard/dashboard-gate';

export default function SellerDashboardPage() {
  return <DashboardGate requiredRole="seller" />;
}

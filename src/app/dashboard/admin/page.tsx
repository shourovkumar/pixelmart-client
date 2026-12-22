import DashboardGate from '../../../components/dashboard/dashboard-gate';

export default function AdminDashboardPage() {
  return <DashboardGate requiredRole="admin" />;
}

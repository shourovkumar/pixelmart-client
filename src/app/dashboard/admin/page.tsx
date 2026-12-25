import AdminPaymentReviews from '../../../components/admin/admin-payment-reviews';
import AdminProductManagement from '../../../components/admin/admin-product-management';
import DashboardGate from '../../../components/dashboard/dashboard-gate';

export default function AdminDashboardPage() {
  return (
    <DashboardGate requiredRole="admin">
      <div className="space-y-10">
        <AdminPaymentReviews />

        <AdminProductManagement />
      </div>
    </DashboardGate>
  );
}

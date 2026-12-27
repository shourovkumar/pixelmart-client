import AdminPaymentReviews from '../../../components/admin/admin-payment-reviews';
import AdminProductManagement from '../../../components/admin/admin-product-management';
import AdminSellerApplications from '../../../components/admin/admin-seller-applications';
import DashboardGate from '../../../components/dashboard/dashboard-gate';

export default function AdminDashboardPage() {
  return (
    <DashboardGate requiredRole="admin">
      <div className="space-y-10">
        <AdminSellerApplications />

        <AdminPaymentReviews />

        <AdminProductManagement />
      </div>
    </DashboardGate>
  );
}

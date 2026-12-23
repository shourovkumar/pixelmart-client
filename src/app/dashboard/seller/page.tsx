import DashboardGate from '../../../components/dashboard/dashboard-gate';
import SellerProductManagement from '../../../components/seller/seller-product-management';

export default function SellerDashboardPage() {
  return (
    <DashboardGate
      requiredRole="seller"
      showBackLink={false}
    >
      <SellerProductManagement />
    </DashboardGate>
  );
}

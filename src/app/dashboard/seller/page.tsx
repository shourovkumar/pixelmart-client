import DashboardGate from '../../../components/dashboard/dashboard-gate';
import SellerProductManagement from '../../../components/seller/seller-product-management';
import SellerSalesDashboard from '../../../components/seller/seller-sales-dashboard';

export default function SellerDashboardPage() {
  return (
    <DashboardGate
      requiredRole="seller"
      showBackLink={false}
    >
      <SellerSalesDashboard />
      <SellerProductManagement />
    </DashboardGate>
  );
}

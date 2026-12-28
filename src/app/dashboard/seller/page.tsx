import DashboardGate from '../../../components/dashboard/dashboard-gate';

import SellerProductManagement from '../../../components/seller/seller-product-management';
import SellerProductReviews from '../../../components/seller/seller-product-reviews';
import SellerSalesDashboard from '../../../components/seller/seller-sales-dashboard';
import SellerStoreSettings from '../../../components/seller/seller-store-settings';

export default function SellerDashboardPage() {
  return (
    <DashboardGate
      requiredRole="seller"
      showBackLink={false}
    >
      <div className="space-y-10">
        {/* Public Creator Storefront settings */}
        <SellerStoreSettings />

        {/* Seller sales and earnings */}
        <SellerSalesDashboard />

        {/* Customer reviews for the Seller's own products */}
        <SellerProductReviews />

        {/* Existing Seller product management */}
        <SellerProductManagement />
      </div>
    </DashboardGate>
  );
}

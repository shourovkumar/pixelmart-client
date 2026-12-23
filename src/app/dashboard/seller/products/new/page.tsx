import DashboardGate from '../../../../../components/dashboard/dashboard-gate';
import ProductUploadForm from '../../../../../components/seller/product-upload-form';

export default function NewSellerProductPage() {
  return (
    <DashboardGate requiredRole="seller">
      <ProductUploadForm />
    </DashboardGate>
  );
}

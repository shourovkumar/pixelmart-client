import { Suspense } from 'react';

import PublicProductDetails from '../../../components/marketplace/public-product-details';

interface ProductDetailsPageProps {
  params: Promise<{
    productId: string;
  }>;
}

function ProductDetailsFallback() {
  return (
    <main className="min-h-[65vh] bg-[#f8fafc] px-4 py-16">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-4 w-40 rounded bg-slate-200" />

        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div className="aspect-[16/11] rounded-3xl bg-slate-200" />

          <div className="space-y-5">
            <div className="h-8 w-4/5 rounded bg-slate-200" />
            <div className="h-20 rounded bg-slate-200" />
            <div className="h-12 rounded bg-slate-200" />
            <div className="h-32 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    </main>
  );
}

async function ProductDetailsContent({
  params,
}: ProductDetailsPageProps) {
  const { productId } = await params;

  return <PublicProductDetails productId={productId} />;
}

export default function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  return (
    <Suspense fallback={<ProductDetailsFallback />}>
      <ProductDetailsContent params={params} />
    </Suspense>
  );
}

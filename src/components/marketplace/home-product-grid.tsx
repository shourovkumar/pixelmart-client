'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

type ProductSort = 'newest' | 'popular';

interface MarketplaceProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string;
  regularPrice: number;
  discountPrice: number | null;
  tags: string[];
  seller: {
    name: string;
  };
  totalSales: number;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
}

interface ProductListResponse {
  success: boolean;
  message: string;
  data?: {
    products: MarketplaceProduct[];
  };
}

interface HomeProductGridProps {
  sort: ProductSort;
  emptyTitle: string;
  emptyDescription: string;
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Recently added';
  }

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function HomepageProductCard({
  product,
}: {
  product: MarketplaceProduct;
}) {
  const currentPrice =
    product.discountPrice ?? product.regularPrice;

  // Product Details page is a later feature.
  // For now, open the existing marketplace with this product searched.
  const marketplaceUrl = `/products?search=${encodeURIComponent(product.name)}`;

  return (
    <Link
      href={marketplaceUrl}
      aria-label={`Find ${product.name} in the marketplace`}
      className="group block h-full"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60">
        {/* Product Thumbnail */}
        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
          {product.thumbnailUrl ? (
            <img
              src={product.thumbnailUrl}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl text-slate-300">
              ◇
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm">
            {product.category}
          </span>

          {product.discountPrice !== null && (
            <span className="absolute right-3 top-3 rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm">
              Discount
            </span>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
              Digital Asset
            </span>

            <span className="text-xs text-slate-400">
              {formatDate(product.createdAt)}
            </span>
          </div>

          <h3 className="mt-3 min-h-12 text-lg font-bold leading-6 text-[#101b32] transition group-hover:text-teal-800">
            {product.name}
          </h3>

          <p className="mt-2 min-h-[4.5rem] line-clamp-3 text-sm leading-6 text-slate-500">
            {product.shortDescription}
          </p>

          {/* Product Tags */}
          {product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Creator and Rating */}
          <div className="mt-5 flex min-h-10 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Creator
              </p>

              <p className="mt-1 text-xs font-semibold text-slate-700">
                {product.seller.name || 'PixelMart Creator'}
              </p>
            </div>

            {product.reviewCount > 0 ? (
              <div className="text-right">
                <p className="text-xs font-bold text-amber-600">
                  ★ {product.averageRating.toFixed(1)}
                </p>

                <p className="mt-1 text-[10px] text-slate-400">
                  {product.reviewCount} reviews
                </p>
              </div>
            ) : (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-700">
                New Listing
              </span>
            )}
          </div>

          {/* Price */}
          <div className="mt-5 flex items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Price
              </p>

              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <p className="text-xl font-extrabold tracking-tight text-[#101b32]">
                  {formatCurrency(currentPrice)}
                </p>

                {product.discountPrice !== null && (
                  <p className="text-xs text-slate-400 line-through">
                    {formatCurrency(product.regularPrice)}
                  </p>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              {product.totalSales} sales
            </p>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 text-sm font-bold text-teal-700 transition group-hover:text-teal-900">
            Find in Marketplace <span aria-hidden="true">↗</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="aspect-[16/10] animate-pulse bg-slate-200" />

      <div className="space-y-4 p-5">
        <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-12 animate-pulse rounded bg-slate-100" />
        <div className="h-8 animate-pulse rounded bg-slate-100" />
        <div className="h-10 animate-pulse rounded bg-slate-100" />
      </div>
    </div>
  );
}

export default function HomeProductGrid({
  sort,
  emptyTitle,
  emptyDescription,
}: HomeProductGridProps) {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({
          page: '1',
          limit: '6',
          sort,
        });

        const response = await fetch(
          `${API_BASE_URL}/api/products?${query.toString()}`,
          {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: {
              Accept: 'application/json',
            },
            signal: controller.signal,
          },
        );

        const result =
          (await response.json()) as ProductListResponse;

        if (
          !response.ok ||
          !result.success ||
          !result.data ||
          !Array.isArray(result.data.products)
        ) {
          throw new Error(
            result.message || 'Unable to load homepage products.',
          );
        }

        setProducts(result.data.products);
      } catch (caughtError) {
        if (
          caughtError instanceof Error &&
          caughtError.name === 'AbortError'
        ) {
          return;
        }

        const message =
          caughtError instanceof Error
            ? caughtError.message
            : 'Unable to load homepage products.';

        setError(message);
        setProducts([]);

        toast.error('Could not load homepage products', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => controller.abort();
  }, [sort, reloadKey]);

  if (loading) {
    return (
      <div
        className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        aria-label="Loading products"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center"
      >
        <h3 className="text-lg font-bold text-red-900">
          Unable to load products
        </h3>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-red-700">
          {error}
        </p>

        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          className="mt-6 rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Retry Loading Products
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center sm:py-16">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
          ✳
        </div>

        <h3 className="mt-5 text-lg font-bold text-[#101b32]">
          {emptyTitle}
        </h3>

        <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
          {emptyDescription}
        </p>

        <Link
          href="/products"
          className="mt-6 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Explore Marketplace ↗
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-400">
          {products.length} {products.length === 1 ? 'product' : 'products'} found
        </p>

        <Link
          href="/products"
          className="text-xs font-bold text-teal-700 transition hover:text-teal-900"
        >
          View All ↗
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <HomepageProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

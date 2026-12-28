'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const PAGE_SIZE = 12;

const PRODUCT_CATEGORIES = [
  'Website Templates',
  'UI Kits',
  'Source Code',
  'Graphics & Illustrations',
  'E-books',
  'Presentation Templates',
  'Other',
] as const;

type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

type SortOption =
  | 'newest'
  | 'popular'
  | 'price-low'
  | 'price-high';

interface MarketplaceProduct {
  id: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  thumbnailUrl: string;
  previewImages: string[];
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
  updatedAt: string;
}

interface Pagination {
  total: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface ProductListData {
  products: MarketplaceProduct[];
  pagination: Pagination;
  filters?: {
    availableFileTypes?: string[];
  };
}

interface PublicProductListingProps {
  initialSearch: string;
  initialCategory: string;
  initialSellerId: string;
}

const EMPTY_PAGINATION: Pagination = {
  total: 0,
  currentPage: 1,
  pageSize: PAGE_SIZE,
  totalPages: 0,
};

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

function ProductCard({
  product,
}: {
  product: MarketplaceProduct;
}) {
  const currentPrice =
    product.discountPrice ?? product.regularPrice;

  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60">
      {/* Product thumbnail */}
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

      {/* Product information */}
      <div className="p-5">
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

        {/* Tags */}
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

        {/* Seller and Rating */}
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
      </div>
    </article>
  );
}

export default function PublicProductListing({
  initialSearch,
  initialCategory,
  initialSellerId,
}: PublicProductListingProps) {
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);

  const [pagination, setPagination] =
    useState<Pagination>(EMPTY_PAGINATION);

  const [searchInput, setSearchInput] =
    useState(initialSearch);

  const [appliedSearch, setAppliedSearch] =
    useState(initialSearch);

  const [category, setCategory] =
    useState(initialCategory);

  const [sort, setSort] = useState<SortOption>('newest');

  const [fileType, setFileType] = useState('');
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [appliedMinPrice, setAppliedMinPrice] = useState('');
  const [appliedMaxPrice, setAppliedMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [availableFileTypes, setAvailableFileTypes] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');

  // Fetch products whenever a filter or page changes.
  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          sort,
        });

        if (appliedSearch) {
          query.set('search', appliedSearch);
        }

        if (initialSellerId) {
          query.set('sellerId', initialSellerId);
        }

        if (category) {
          query.set('category', category);
        }

        if (fileType) {
          query.set('fileType', fileType);
        }

        if (appliedMinPrice !== '') {
          query.set('minPrice', appliedMinPrice);
        }

        if (appliedMaxPrice !== '') {
          query.set('maxPrice', appliedMaxPrice);
        }

        if (minRating !== '') {
          query.set('minRating', minRating);
        }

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
          (await response.json()) as ApiResponse<ProductListData>;

        if (
          !response.ok ||
          !result.success ||
          !result.data ||
          !Array.isArray(result.data.products)
        ) {
          throw new Error(
            result.message || 'Unable to load marketplace products.',
          );
        }

        setProducts(result.data.products);
        setPagination(result.data.pagination);
        setAvailableFileTypes(
          result.data.filters?.availableFileTypes ?? [],
        );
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
            : 'Unable to load marketplace products.';

        setError(message);
        setProducts([]);
        setPagination(EMPTY_PAGINATION);

        toast.error('Could not load products', {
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
  }, [
    appliedSearch,
    initialSellerId,
    category,
    sort,
    fileType,
    appliedMinPrice,
    appliedMaxPrice,
    minRating,
    page,
    refreshKey,
  ]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setPage(1);
    setAppliedSearch(searchInput.trim());
    setAppliedMinPrice(minPriceInput.trim());
    setAppliedMaxPrice(maxPriceInput.trim());
  }

  function handleClearFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setCategory('');
    setSort('newest');
    setFileType('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setAppliedMinPrice('');
    setAppliedMaxPrice('');
    setMinRating('');
    setPage(1);
  }

  const showingStart =
    pagination.total === 0
      ? 0
      : (pagination.currentPage - 1) * PAGE_SIZE + 1;

  const showingEnd = Math.min(
    pagination.currentPage * PAGE_SIZE,
    pagination.total,
  );

  const hasActiveFilters =
    appliedSearch !== '' ||
    category !== '' ||
    sort !== 'newest' ||
    fileType !== '' ||
    appliedMinPrice !== '' ||
    appliedMaxPrice !== '' ||
    minRating !== '';

  return (
    <div className="space-y-8">
      {/* Marketplace filters */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <form
          onSubmit={handleSearch}
          className="grid gap-5 lg:grid-cols-4"
        >
          <div className="lg:col-span-2">
            <label
              htmlFor="marketplace-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Search products
            </label>

            <input
              id="marketplace-search"
              type="search"
              maxLength={100}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search templates, creators, graphics..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="marketplace-category"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Category
            </label>

            <select
              id="marketplace-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All categories</option>

              {PRODUCT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="marketplace-sort"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Sort products
            </label>

            <select
              id="marketplace-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as SortOption);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Most Popular</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>

          <div className="grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
          <div>
            <label
              htmlFor="marketplace-file-type"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              File Type
            </label>

            <select
              id="marketplace-file-type"
              value={fileType}
              onChange={(event) => {
                setFileType(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All file types</option>

              {availableFileTypes.map((item) => (
                <option key={item} value={item}>
                  {item.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="marketplace-min-price"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Minimum Price ($)
            </label>

            <input
              id="marketplace-min-price"
              type="number"
              min={0}
              max={maxPriceInput !== '' ? Number(maxPriceInput) : 1000000}
              step="0.01"
              value={minPriceInput}
              onChange={(event) => setMinPriceInput(event.target.value)}
              placeholder="No minimum"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="marketplace-max-price"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Maximum Price ($)
            </label>

            <input
              id="marketplace-max-price"
              type="number"
              min={minPriceInput !== '' ? Number(minPriceInput) : 0}
              max={1000000}
              step="0.01"
              value={maxPriceInput}
              onChange={(event) => setMaxPriceInput(event.target.value)}
              placeholder="No maximum"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="marketplace-min-rating"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Minimum Rating
            </label>

            <select
              id="marketplace-min-rating"
              value={minRating}
              onChange={(event) => {
                setMinRating(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">Any rating</option>
              <option value="1">1.0+ stars</option>
              <option value="2">2.0+ stars</option>
              <option value="3">3.0+ stars</option>
              <option value="4">4.0+ stars</option>
              <option value="5">5.0 stars</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#101b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Search Products
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Clear Filters
            </button>
          </div>
        </form>
      </section>

      {/* Listing summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101b32]">
            {initialSellerId ? 'Creator Collection' : 'Marketplace Collection'}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {initialSellerId
              ? 'Explore approved digital products from this independent creator.'
              : 'Discover quality digital resources from independent creators.'}
          </p>
        </div>

        <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
          {pagination.total} approved product
          {pagination.total === 1 ? '' : 's'}
        </span>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
        >
          <h3 className="font-bold text-red-800">
            Unable to load products
          </h3>

          <p className="mt-2 text-sm leading-6 text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={() => setRefreshKey((current) => current + 1)}
            className="mt-4 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && products.length === 0 && !error && (
        <div
          aria-live="polite"
          className="flex min-h-72 items-center justify-center rounded-2xl border border-slate-200 bg-white"
        >
          <div className="text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />

            <p className="mt-4 text-sm font-medium text-slate-600">
              Discovering digital products...
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Loading approved marketplace listings.
            </p>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && products.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
            ⌕
          </div>

          <h3 className="mt-6 text-xl font-bold text-[#101b32]">
            {hasActiveFilters
              ? 'No matching products found.'
              : 'Our marketplace collection is getting ready.'}
          </h3>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-500">
            {hasActiveFilters
              ? 'Try another search term or category to discover available digital resources.'
              : 'Approved digital products will appear here as creators publish their work.'}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-7 rounded-xl bg-[#101b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Clear All Filters
            </button>
          )}
        </div>
      )}

      {/* Product grid */}
      {products.length > 0 && (
        <div className="space-y-7">
          <div
            className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}
            aria-busy={loading}
          >
            {products.map((product) => (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="block h-full"
              >
                <ProductCard product={product} />
              </Link>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Showing {showingStart}–{showingEnd} of {pagination.total} products
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={loading || page <= 1}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <span className="min-w-20 text-center text-xs font-medium text-slate-500">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={
                  loading ||
                  pagination.totalPages === 0 ||
                  page >= pagination.totalPages
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Background refresh indicator */}
      {loading && products.length > 0 && (
        <p
          role="status"
          className="text-center text-xs text-slate-400"
        >
          Updating marketplace results...
        </p>
      )}
    </div>
  );
}

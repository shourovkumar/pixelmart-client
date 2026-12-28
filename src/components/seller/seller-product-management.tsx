'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import SellerProductEditor from './seller-product-editor';
import SellerProductArchiveDialog from './seller-product-archive-dialog';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const PAGE_SIZE = 10;

const PRODUCT_CATEGORIES = [
  'Website Templates',
  'UI Kits',
  'Source Code',
  'Graphics & Illustrations',
  'E-books',
  'Presentation Templates',
  'Other',
] as const;

type ProductStatus = 'pending' | 'approved' | 'rejected' | 'archived';
type StatusFilter = ProductStatus | 'all';

interface SellerProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  previewImages: string[];
  tags: string[];
  totalSales: number;
  averageRating: number;
  reviewCount: number;
  file: {
    originalName: string;
    contentType: string;
    sizeBytes: number;
  };
  regularPrice: number;
  discountPrice: number | null;
  status: ProductStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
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
  products: SellerProduct[];
  pagination: Pagination;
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
    return '—';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(date);
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return 'Unknown size';
  }

  if (bytes < 1024) {
    return `${bytes} bytes`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusClasses(status: ProductStatus): string {
  const classes: Record<ProductStatus, string> = {
    pending: 'border-amber-200 bg-amber-50 text-amber-800',
    approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    rejected: 'border-red-200 bg-red-50 text-red-800',
    archived: 'border-slate-200 bg-slate-100 text-slate-700',
  };

  return classes[status];
}

function StatusBadge({ status }: { status: ProductStatus | 'all' }) {
  if (status === 'all') {
    return (
      <span className="inline-flex rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
        All statuses
      </span>
    );
  }

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusClasses(status)}`}
    >
      {status}
    </span>
  );
}

export default function SellerProductManagement() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [pagination, setPagination] =
    useState<Pagination>(EMPTY_PAGINATION);

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('all');

  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingProduct, setEditingProduct] = useState<SellerProduct | null>(null);
  const [archivingProduct, setArchivingProduct] = useState<SellerProduct | null>(null);

  const refreshRequested = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({
          status: statusFilter,
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        if (categoryFilter) {
          query.set('category', categoryFilter);
        }

        if (appliedSearch) {
          query.set('search', appliedSearch);
        }

        const response = await fetch(
          `${API_BASE_URL}/api/products/mine?${query.toString()}`,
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

        const result = (await response.json().catch(() => null)) as
          | ApiResponse<ProductListData>
          | null;

        if (
          !response.ok ||
          !result?.success ||
          !result.data ||
          !Array.isArray(result.data.products)
        ) {
          throw new Error(
            result?.message || 'Unable to load your products.',
          );
        }

        setProducts(result.data.products);
        setPagination(result.data.pagination);

        if (refreshRequested.current) {
          toast.success('Your product list has been refreshed.');
          refreshRequested.current = false;
        }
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
            : 'Unable to load your products.';

        setError(message);
        setProducts([]);
        setPagination(EMPTY_PAGINATION);
        toast.error('Could not load products', {
          description: message,
        });
        refreshRequested.current = false;
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => controller.abort();
  }, [
    statusFilter,
    categoryFilter,
    appliedSearch,
    page,
    reloadKey,
  ]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  }

  function handleClearFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setCategoryFilter('');
    setStatusFilter('all');
    setPage(1);
  }

  function handleRefresh() {
    refreshRequested.current = true;
    setReloadKey((current) => current + 1);
  }

  const showingStart =
    pagination.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;

  const showingEnd = Math.min(
    page * PAGE_SIZE,
    pagination.total,
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
            Seller Studio
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101b32] sm:text-3xl">
            My Products
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
            Track your submitted products and review their marketplace
            approval status.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:opacity-50"
          >
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>

          <Link
            href="/dashboard/seller/products/new"
            className="rounded-xl bg-[#101b32] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            + Add New Product
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="grid gap-4 lg:grid-cols-4"
        >
          <div className="lg:col-span-2">
            <label
              htmlFor="seller-product-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Search products
            </label>

            <input
              id="seller-product-search"
              type="search"
              maxLength={100}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by product or file name..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="seller-product-status"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Product status
            </label>

            <select
              id="seller-product-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="seller-product-category"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Category
            </label>

            <select
              id="seller-product-category"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="">All categories</option>

              {PRODUCT_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-4">
            <button
              type="submit"
              className="rounded-xl bg-[#101b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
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
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-bold text-slate-900">
              Submitted Products
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {pagination.total} product
              {pagination.total === 1 ? '' : 's'} found
            </p>
          </div>

          <StatusBadge status={statusFilter} />
        </div>

        {error && (
          <div
            role="alert"
            className="m-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center px-5 py-12">
            <div className="text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
              <p className="mt-4 text-sm text-slate-500">
                Loading your products...
              </p>
            </div>
          </div>
        ) : !error && products.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
              ◇
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              No products found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {appliedSearch || categoryFilter || statusFilter !== 'all'
                ? 'No products match the selected filters. Try changing your search or filters.'
                : 'You have not submitted any products yet. Upload your first digital product to get started.'}
            </p>

            {!appliedSearch &&
              !categoryFilter &&
              statusFilter === 'all' && (
                <Link
                  href="/dashboard/seller/products/new"
                  className="mt-6 inline-flex rounded-xl bg-[#101b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Submit Your First Product
                </Link>
              )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-semibold">Product</th>
                  <th className="px-5 py-4 font-semibold">Price</th>
                  <th className="px-5 py-4 font-semibold">Sales</th>
                  <th className="px-5 py-4 font-semibold">Rating</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Submitted</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr key={product.id} className="align-middle">
                    <td className="px-5 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                          {product.thumbnailUrl ? (
                            <img
                              src={product.thumbnailUrl}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xl text-slate-400">
                              ◇
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="max-w-sm truncate text-sm font-bold text-slate-900">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {product.category}
                          </p>

                          <p className="mt-1 max-w-sm truncate text-xs text-slate-400">
                            {product.file.originalName}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {formatFileSize(product.file.sizeBytes)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-900">
                        {formatCurrency(
                          product.discountPrice ?? product.regularPrice,
                        )}
                      </p>

                      {product.discountPrice !== null && (
                        <p className="mt-1 text-xs text-slate-400 line-through">
                          {formatCurrency(product.regularPrice)}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {(product.totalSales ?? 0).toLocaleString('en-US')}
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {(product.averageRating ?? 0).toFixed(1)} / 5
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {product.reviewCount ?? 0} reviews
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={product.status} />
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(product.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {product.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => setEditingProduct(product)}
                            className="rounded-lg border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                          >
                            Edit
                          </button>
                        )}

                        {product.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={() => setArchivingProduct(product)}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Archive
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {products.map(
              (product) =>
                product.status === 'rejected' &&
                product.rejectionReason && (
                  <div
                    key={`${product.id}-rejection`}
                    className="border-t border-red-100 bg-red-50/70 px-5 py-4"
                  >
                    <p className="text-xs font-bold uppercase tracking-wide text-red-700">
                      Rejection reason — {product.name}
                    </p>

                    <p className="mt-2 text-sm leading-6 text-red-800">
                      {product.rejectionReason}
                    </p>
                  </div>
                ),
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
          <p className="text-xs text-slate-500">
            Showing {showingStart}–{showingEnd} of {pagination.total}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-xs text-slate-500">
              Page {pagination.totalPages === 0 ? 0 : pagination.currentPage}
              {' '}of {pagination.totalPages}
            </span>

            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={
                loading ||
                pagination.totalPages === 0 ||
                page >= pagination.totalPages
              }
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      {editingProduct && (
        <SellerProductEditor
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSaved={() => {
            setEditingProduct(null);
            setReloadKey(value => value + 1);
          }}
        />
      )}

      {archivingProduct && (
        <SellerProductArchiveDialog
          product={archivingProduct}
          onClose={() => setArchivingProduct(null)}
          onArchived={() => {
            setArchivingProduct(null);
            setReloadKey(value => value + 1);
          }}
        />
      )}
    </section>
  );
}

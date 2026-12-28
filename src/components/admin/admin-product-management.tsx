'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import AdminProductDeleteDialog from './admin-product-delete-dialog';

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

interface AdminProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string;
  file: {
    originalName: string;
    contentType: string;
    sizeBytes: number;
  };
  regularPrice: number;
  discountPrice: number | null;
  seller: {
    id: string;
    name: string;
  };
  status: ProductStatus;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AdminProductDetails extends AdminProduct {
  description: string;
  previewImages: string[];
  fileType: string;
  fileSize: number;
  tags: string[];
  reviewedAt: string | null;
  reviewedBy: string | null;
  totalSales: number;
  averageRating: number;
  reviewCount: number;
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
  products: AdminProduct[];
  pagination: Pagination;
}

interface ProductDetailsData {
  product: AdminProductDetails;
  fileAccess: {
    downloadUrl: string;
    expiresInSeconds: number;
  };
}

interface ProductActionTarget {
  id: string;
  name: string;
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

function formatDate(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(date);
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

function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold capitalize ${getStatusClasses(status)}`}
    >
      {status}
    </span>
  );
}

export default function AdminProductManagement() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [pagination, setPagination] =
    useState<Pagination>(EMPTY_PAGINATION);

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>('pending');

  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [selectedProduct, setSelectedProduct] =
    useState<AdminProductDetails | null>(null);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [downloadExpiry, setDownloadExpiry] = useState(0);

  const [actionId, setActionId] = useState<string | null>(null);

  // Custom approval confirmation modal.
  const [approveTarget, setApproveTarget] =
    useState<ProductActionTarget | null>(null);
  const [approveSubmitting, setApproveSubmitting] = useState(false);

  // Rejection modal.
  const [rejectTarget, setRejectTarget] =
    useState<ProductActionTarget | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectSubmitting, setRejectSubmitting] = useState(false);

  // Custom archive confirmation modal.
  const [archiveTarget, setArchiveTarget] =
    useState<ProductActionTarget | null>(null);
  const [archiveSubmitting, setArchiveSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<ProductActionTarget | null>(null);

  // Load products whenever the active filters or page changes.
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
          `${API_BASE_URL}/api/admin/products?${query.toString()}`,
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

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message || 'Unable to load marketplace products.',
          );
        }

        setProducts(result.data.products);
        setPagination(result.data.pagination);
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
        toast.error('Could not load products', {
          description: message,
        });

        setProducts([]);
        setPagination(EMPTY_PAGINATION);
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
    setNotice('');
    setActionError('');
  }

  function handleClearFilters() {
    setSearchInput('');
    setAppliedSearch('');
    setCategoryFilter('');
    setStatusFilter('pending');
    setPage(1);
    setNotice('');
    setActionError('');
  }

  async function handleViewDetails(productId: string) {
    setDetailsOpen(true);
    setDetailsLoading(true);
    setDetailsError('');
    setSelectedProduct(null);
    setDownloadUrl('');
    setDownloadExpiry(0);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/products/${productId}`,
        {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const result =
        (await response.json()) as ApiResponse<ProductDetailsData>;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message || 'Unable to retrieve product details.',
        );
      }

      setSelectedProduct(result.data.product);
      setDownloadUrl(result.data.fileAccess.downloadUrl);
      setDownloadExpiry(result.data.fileAccess.expiresInSeconds);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to retrieve product details.';

      setDetailsError(message);
      toast.error('Could not load product details', {
        description: message,
      });
    } finally {
      setDetailsLoading(false);
    }
  }

  // Open the custom approval confirmation modal.
  function openApproveDialog(
    product: AdminProduct | AdminProductDetails,
  ) {
    setDetailsOpen(false);
    setRejectTarget(null);
    setArchiveTarget(null);

    setApproveTarget({
      id: product.id,
      name: product.name,
    });

    setActionError('');
    setNotice('');
  }

  // Perform approval after Admin confirmation.
  async function handleApproveConfirm() {
    if (!approveTarget || approveSubmitting) {
      return;
    }

    const target = approveTarget;

    setApproveSubmitting(true);
    setActionId(target.id);
    setActionError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/products/${target.id}/approve`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          product: AdminProduct;
        }>;

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to approve product.');
      }

      setNotice(`"${target.name}" was approved successfully.`);

      toast.success('Product approved', {
        description: `"${target.name}" is now approved.`,
      });

      setApproveTarget(null);
      setDetailsOpen(false);
      setSelectedProduct(null);
      setReloadKey((current) => current + 1);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to approve product.';

      setActionError(message);

      toast.error('Product approval failed', {
        description: message,
      });
    } finally {
      setApproveSubmitting(false);
      setActionId(null);
    }
  }

  // Open the rejection modal.
  function openRejectDialog(
    product: AdminProduct | AdminProductDetails,
  ) {
    setDetailsOpen(false);
    setApproveTarget(null);
    setArchiveTarget(null);

    setRejectTarget({
      id: product.id,
      name: product.name,
    });

    setRejectReason('');
    setActionError('');
  }

  // Submit the rejection reason.
  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!rejectTarget || rejectSubmitting) {
      return;
    }

    const reason = rejectReason.trim();

    if (reason.length < 10 || reason.length > 500) {
      const message =
        'Rejection reason must contain between 10 and 500 characters.';

      setActionError(message);
      toast.error(message);
      return;
    }

    const target = rejectTarget;

    setRejectSubmitting(true);
    setActionId(target.id);
    setActionError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/products/${target.id}/reject`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ reason }),
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          product: AdminProduct;
        }>;

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to reject product.');
      }

      setNotice(`"${target.name}" was rejected.`);

      toast.success('Product rejected', {
        description: `"${target.name}" has been rejected.`,
      });

      setRejectTarget(null);
      setRejectReason('');
      setReloadKey((current) => current + 1);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to reject product.';

      setActionError(message);

      toast.error('Product rejection failed', {
        description: message,
      });
    } finally {
      setRejectSubmitting(false);
      setActionId(null);
    }
  }

  // Open the custom archive confirmation modal.
  function openArchiveDialog(
    product: AdminProduct | AdminProductDetails,
  ) {
    if (
      product.status !== 'approved' &&
      product.status !== 'rejected'
    ) {
      toast.error('This product cannot be archived', {
        description: 'Only approved or rejected products can be archived.',
      });
      return;
    }

    setApproveTarget(null);
    setRejectTarget(null);

    setArchiveTarget({
      id: product.id,
      name: product.name,
    });

    setActionError('');
    setNotice('');
  }

  // Archive the product only after Admin confirmation.
  async function handleArchiveConfirm() {
    if (!archiveTarget || archiveSubmitting) {
      return;
    }

    const target = archiveTarget;

    setArchiveSubmitting(true);
    setActionId(target.id);
    setActionError('');
    setNotice('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/admin/products/${target.id}/archive`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          product: AdminProduct;
        }>;

      if (!response.ok || !result.success || !result.data?.product) {
        throw new Error(result.message || 'Unable to archive product.');
      }

      setNotice(`"${target.name}" was archived successfully.`);

      toast.success('Product archived', {
        description: `"${target.name}" has been moved to Archived products.`,
      });

      setArchiveTarget(null);
      setDetailsOpen(false);
      setSelectedProduct(null);
      setDownloadUrl('');
      setDownloadExpiry(0);

      setReloadKey((current) => current + 1);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to archive product.';

      setActionError(message);

      toast.error('Product archiving failed', {
        description: message,
      });
    } finally {
      setArchiveSubmitting(false);
      setActionId(null);
    }
  }

  return (
    <section className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
            Marketplace moderation
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#101b32] sm:text-3xl">
            Product Management
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
            Review Seller submissions, inspect product files, and manage
            which products are eligible to appear in the marketplace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : '↻ Refresh List'}
        </button>
      </div>

      {/* Notices */}
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {notice}
        </div>
      )}

      {actionError && !rejectTarget && !approveTarget && !archiveTarget && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form onSubmit={handleSearch} className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="admin-product-search"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Search products
            </label>

            <input
              id="admin-product-search"
              type="search"
              maxLength={100}
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by product or seller name..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />
          </div>

          <div>
            <label
              htmlFor="admin-product-status"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Product status
            </label>

            <select
              id="admin-product-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
                setNotice('');
                setActionError('');
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
              <option value="all">All products</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-product-category"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Category
            </label>

            <select
              id="admin-product-category"
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
                setNotice('');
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

      {/* Product list */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="font-bold text-slate-900">
              Submitted Products
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              {pagination.total} product{pagination.total === 1 ? '' : 's'} found
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold capitalize text-slate-600">
            {statusFilter === 'all' ? 'All statuses' : statusFilter}
          </span>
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
                Loading marketplace products...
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
              There are no products matching the selected filters. Try
              another status, category, or search term.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-semibold">Product</th>
                  <th className="px-5 py-4 font-semibold">Seller</th>
                  <th className="px-5 py-4 font-semibold">Price</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 font-semibold">Submitted</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {products.map((product) => (
                  <tr
                    key={product.id}
                    className="align-middle hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                          {product.thumbnailUrl ? (
                            <img
                              src={product.thumbnailUrl}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-xl text-slate-400">◇</span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="max-w-xs truncate text-sm font-bold text-slate-900">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {product.category}
                          </p>

                          <p className="mt-1 max-w-xs truncate text-xs text-slate-400">
                            {product.file.originalName}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-800">
                        {product.seller.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">Seller</p>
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

                    <td className="px-5 py-4">
                      <StatusBadge status={product.status} />
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(product.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleViewDetails(product.id)}
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800"
                        >
                          View
                        </button>

                        {product.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => openApproveDialog(product)}
                              disabled={actionId === product.id}
                              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Approve
                            </button>

                            <button
                              type="button"
                              onClick={() => openRejectDialog(product)}
                              disabled={actionId === product.id}
                              className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}

                        {(product.status === 'approved' ||
                          product.status === 'rejected') && (
                          <button
                            type="button"
                            onClick={() => openArchiveDialog(product)}
                            disabled={actionId === product.id}
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionId === product.id ? '...' : 'Archive'}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget({
                              id: product.id,
                              name: product.name,
                            });
                            setActionError('');
                            setNotice('');
                          }}
                          disabled={actionId === product.id}
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
          <p className="text-xs text-slate-500">
            Page {pagination.totalPages === 0 ? 0 : pagination.currentPage}
            {' '}of {pagination.totalPages}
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

      {/* Product details modal */}
      {detailsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-product-details-title"
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Product review
                </p>
                <h2
                  id="admin-product-details-title"
                  className="mt-1 text-lg font-bold text-slate-900"
                >
                  Product Details
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                aria-label="Close product details"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-500 hover:bg-slate-50"
              >
                ×
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex min-h-64 items-center justify-center p-8">
                <div className="text-center">
                  <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
                  <p className="mt-4 text-sm text-slate-500">
                    Retrieving product details...
                  </p>
                </div>
              </div>
            ) : detailsError ? (
              <div className="p-7">
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {detailsError}
                </div>
              </div>
            ) : selectedProduct ? (
              <div className="space-y-6 p-5 sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row">
                  <div className="flex h-40 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 sm:w-52">
                    {selectedProduct.thumbnailUrl ? (
                      <img
                        src={selectedProduct.thumbnailUrl}
                        alt={selectedProduct.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-4xl text-slate-400">◇</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={selectedProduct.status} />
                      <span className="text-xs text-slate-400">
                        {selectedProduct.category}
                      </span>
                    </div>

                    <h3 className="mt-3 text-xl font-bold text-slate-900">
                      {selectedProduct.name}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {selectedProduct.shortDescription}
                    </p>

                    <p className="mt-3 text-sm font-bold text-slate-900">
                      {formatCurrency(
                        selectedProduct.discountPrice ??
                          selectedProduct.regularPrice,
                      )}

                      {selectedProduct.discountPrice !== null && (
                        <span className="ml-2 text-xs font-normal text-slate-400 line-through">
                          {formatCurrency(selectedProduct.regularPrice)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Seller
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {selectedProduct.seller.name}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Submitted
                    </p>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {formatDate(selectedProduct.createdAt)}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Full Description
                  </h4>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {selectedProduct.description}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-slate-900">
                    Digital Product File
                  </h4>

                  <p className="mt-3 break-all text-sm font-semibold text-slate-800">
                    {selectedProduct.file.originalName}
                  </p>

                  <div className="mt-2 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                    <p>
                      Size: {formatFileSize(selectedProduct.file.sizeBytes)}
                    </p>
                    <p>
                      Type: {selectedProduct.file.contentType}
                    </p>
                  </div>

                  {downloadUrl ? (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <a
                        href={downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex rounded-xl bg-[#101b32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                      >
                        Download Private File ↗
                      </a>

                      <span className="text-xs text-slate-400">
                        Link valid for {downloadExpiry} seconds
                      </span>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400">
                      Private download link is unavailable.
                    </p>
                  )}
                </div>

                {selectedProduct.previewImages.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      Preview Images
                    </h4>

                    <div className="mt-3 flex flex-wrap gap-3">
                      {selectedProduct.previewImages.map((url, index) => (
                        <a
                          key={`${url}-${index}`}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                        >
                          Preview {index + 1} ↗
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProduct.tags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Tags</h4>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {selectedProduct.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedProduct.rejectionReason && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-red-700">
                      Rejection Reason
                    </p>
                    <p className="mt-2 text-sm leading-6 text-red-800">
                      {selectedProduct.rejectionReason}
                    </p>
                  </div>
                )}

                {selectedProduct.status === 'pending' && (
                  <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => openRejectDialog(selectedProduct)}
                      className="rounded-xl border border-red-200 px-5 py-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Reject Product
                    </button>

                    <button
                      type="button"
                      onClick={() => openApproveDialog(selectedProduct)}
                      className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve Product
                    </button>
                  </div>
                )}

                {(selectedProduct.status === 'approved' ||
                  selectedProduct.status === 'rejected') && (
                  <div className="flex justify-end border-t border-slate-100 pt-5">
                    <button
                      type="button"
                      onClick={() => openArchiveDialog(selectedProduct)}
                      className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                    >
                      Archive Product
                    </button>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* Custom approval confirmation modal */}
      {approveTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-product-title"
            aria-describedby="approve-product-description"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="p-6 sm:p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                Marketplace moderation
              </p>

              <h2
                id="approve-product-title"
                className="mt-2 text-xl font-bold tracking-tight text-slate-900"
              >
                Approve Product?
              </h2>

              <p
                id="approve-product-description"
                className="mt-2 text-sm leading-6 text-slate-500"
              >
                Please confirm that this product has been reviewed and is
                ready to become eligible for the marketplace.
              </p>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Product
                </p>
                <p className="mt-2 break-words text-sm font-bold text-slate-900">
                  {approveTarget.name}
                </p>
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {actionError}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setApproveTarget(null);
                    setActionError('');
                  }}
                  disabled={approveSubmitting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => void handleApproveConfirm()}
                  disabled={approveSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {approveSubmitting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {approveSubmitting ? 'Approving...' : 'Confirm Approval'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Custom archive confirmation modal */}
      {archiveTarget && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-product-title"
            aria-describedby="archive-product-description"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="p-6 sm:p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6"
                  aria-hidden="true"
                >
                  <path d="M3 7h18" />
                  <path d="M5 7v13h14V7" />
                  <path d="M4 4h16v3H4z" />
                  <path d="M9 12h6" />
                </svg>
              </div>

              <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                Product management
              </p>

              <h2
                id="archive-product-title"
                className="mt-2 text-xl font-bold tracking-tight text-slate-900"
              >
                Archive Product?
              </h2>

              <p
                id="archive-product-description"
                className="mt-2 text-sm leading-6 text-slate-500"
              >
                This product will be moved to the archived collection and
                will no longer remain in its current status.
              </p>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Product
                </p>

                <p className="mt-2 break-words text-sm font-bold text-slate-900">
                  {archiveTarget.name}
                </p>
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                <p className="text-xs leading-5 text-amber-800">
                  The product record and uploaded file will be preserved.
                  You can find the product later using the Archived filter.
                </p>
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {actionError}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setArchiveTarget(null);
                    setActionError('');
                  }}
                  disabled={archiveSubmitting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => void handleArchiveConfirm()}
                  disabled={archiveSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {archiveSubmitting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {archiveSubmitting ? 'Archiving...' : 'Confirm Archive'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <AdminProductDeleteDialog
          product={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onFinished={() => {
            setDeleteTarget(null);
            setDetailsOpen(false);
            setSelectedProduct(null);
            setReloadKey(value => value + 1);
          }}
        />
      )}

      {/* Reject product modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-product-title"
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-xl font-bold text-red-600">
              !
            </div>

            <h2
              id="reject-product-title"
              className="mt-5 text-xl font-bold text-slate-900"
            >
              Reject Product
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              You are rejecting{' '}
              <span className="font-semibold text-slate-800">
                {rejectTarget.name}
              </span>
              . Provide a clear reason so the Seller understands the decision.
            </p>

            <form onSubmit={handleRejectSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="product-rejection-reason"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Rejection Reason
                </label>

                <textarea
                  id="product-rejection-reason"
                  required
                  minLength={10}
                  maxLength={500}
                  rows={5}
                  value={rejectReason}
                  disabled={rejectSubmitting}
                  onChange={(event) => setRejectReason(event.target.value)}
                  placeholder="Explain what needs to be corrected before this product can be approved..."
                  className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {rejectReason.length}/500 (minimum 10)
                </p>
              </div>

              {actionError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {actionError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setRejectTarget(null);
                    setRejectReason('');
                    setActionError('');
                  }}
                  disabled={rejectSubmitting}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    rejectSubmitting ||
                    rejectReason.trim().length < 10 ||
                    rejectReason.trim().length > 500
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {rejectSubmitting && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  )}
                  {rejectSubmitting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

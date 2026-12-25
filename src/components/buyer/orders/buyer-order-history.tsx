'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import type {
  BuyerOrder,
  BuyerOrdersResponse,
  OrderPagination,
} from './order-types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const ORDERS_PER_PAGE = 10;

function formatCurrency(
  value: number,
  currency: string,
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatStatus(value: string): string {
  return value
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getOrderStatusStyle(status: string): string {
  switch (status) {
    case 'completed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';

    case 'pending_payment':
      return 'border-amber-200 bg-amber-50 text-amber-800';

    case 'cancelled':
    case 'expired':
      return 'border-slate-200 bg-slate-100 text-slate-600';

    case 'refunded':
      return 'border-blue-200 bg-blue-50 text-blue-700';

    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

function getPaymentStatusStyle(status: string): string {
  switch (status) {
    case 'paid':
      return 'text-emerald-700';

    case 'pending':
      return 'text-amber-700';

    case 'review_required':
      return 'text-violet-700';

    case 'failed':
    case 'cancelled':
      return 'text-rose-600';

    case 'expired':
      return 'text-slate-500';

    case 'refunded':
      return 'text-blue-700';

    default:
      return 'text-slate-600';
  }
}

function OrderHistorySkeleton() {
  return (
    <div className="mt-8 animate-pulse space-y-5">
      <div className="h-24 rounded-2xl bg-slate-200" />

      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="h-5 w-44 rounded bg-slate-200" />

          <div className="mt-5 h-4 w-60 rounded bg-slate-200" />

          <div className="mt-6 h-16 rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

function OrderHistoryEmptyState() {
  return (
    <div className="mt-8 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-teal-50 text-4xl text-teal-700">
        ◇
      </div>

      <h2 className="mt-6 text-2xl font-bold text-[#101b32]">
        No Orders Yet
      </h2>

      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
        Your purchases will appear here after you place your first
        order. Explore PixelMart and discover useful digital products.
      </p>

      <Link
        href="/products"
        className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
      >
        Explore Marketplace
      </Link>
    </div>
  );
}

interface BuyerOrderHistoryProps {
  initialOrderNumber?: string;
}

export default function BuyerOrderHistory({
  initialOrderNumber,
}: BuyerOrderHistoryProps) {
  const router = useRouter();

  const [orders, setOrders] = useState<BuyerOrder[]>([]);

  const [pagination, setPagination] =
    useState<OrderPagination | null>(null);

  const [page, setPage] = useState(1);

  const [refreshKey, setRefreshKey] = useState(0);

  const [status, setStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading');

  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setStatus('loading');
      setError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/orders?page=${page}&limit=${ORDERS_PER_PAGE}`,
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

        const payload = (await response
          .json()
          .catch(() => null)) as BuyerOrdersResponse | null;

        if (response.status === 401) {
          router.replace(
            '/login?callbackURL=%2Fdashboard%2Fbuyer%2Forders',
          );
          return;
        }

        if (
          !response.ok ||
          !payload?.success ||
          !payload.data?.orders ||
          !payload.data.pagination
        ) {
          throw new Error(
            payload?.message || 'Unable to retrieve your Orders.',
          );
        }

        setOrders(payload.data.orders);
        setPagination(payload.data.pagination);
        setStatus('ready');
      } catch (requestError) {
        if (
          requestError instanceof Error &&
          requestError.name === 'AbortError'
        ) {
          return;
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Something went wrong while loading your Orders.',
        );

        setStatus('error');
      }
    }

    void loadOrders();

    return () => {
      controller.abort();
    };
  }, [page, refreshKey, router]);

  function handleRefresh() {
    setRefreshKey((current) => current + 1);
  }

  return (
    <main className="min-h-[60vh] bg-[#f4f6fa] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Breadcrumb */}
        <Link
          href="/dashboard/buyer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 transition hover:text-teal-900"
        >
          ← Buyer Dashboard
        </Link>

        {/* Heading */}
        <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Buyer Workspace
            </p>

            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101b32] sm:text-4xl">
              My Orders
            </h1>

            <p className="mt-3 text-sm leading-7 text-slate-500">
              Track your purchases and review your order details.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={status === 'loading'}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {status === 'loading' ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {/* Summary */}
        {status !== 'error' && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Orders
            </p>

            <p className="mt-2 text-3xl font-extrabold text-[#101b32]">
              {pagination?.totalItems ?? '—'}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Your purchase history on PixelMart.
            </p>
          </div>
        )}

        {/* Loading */}
        {status === 'loading' && <OrderHistorySkeleton />}

        {/* Error */}
        {status === 'error' && (
          <div className="mt-8 rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl text-rose-600">
              !
            </div>

            <h2 className="mt-5 text-xl font-bold text-[#101b32]">
              Unable to Load Orders
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              className="mt-6 rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty */}
        {status === 'ready' && orders.length === 0 && (
          <OrderHistoryEmptyState />
        )}

        {/* Order List */}
        {status === 'ready' && orders.length > 0 && (
          <>
            <section className="mt-8 space-y-5">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-teal-200 hover:shadow-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:px-6">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Order Number
                      </p>

                      <h2 className="mt-1 break-all text-sm font-extrabold text-[#101b32] sm:text-base">
                        {order.orderNumber}
                      </h2>

                      <p className="mt-2 text-xs text-slate-500">
                        Placed on {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <span
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold ${getOrderStatusStyle(order.orderStatus)}`}
                      >
                        {formatStatus(order.orderStatus)}
                      </span>

                      <span
                        className={`rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold ${getPaymentStatusStyle(order.paymentStatus)}`}
                      >
                        Payment: {formatStatus(order.paymentStatus)}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6">
                    <div className="space-y-3">
                      {order.items.slice(0, 2).map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-center gap-3"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-lg font-black text-teal-700">
                            P
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#101b32]">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {item.category} · {item.fileType}
                            </p>
                          </div>

                          <p className="shrink-0 text-sm font-bold text-[#101b32]">
                            {formatCurrency(
                              item.lineTotal,
                              order.currency,
                            )}
                          </p>
                        </div>
                      ))}

                      {order.items.length > 2 && (
                        <p className="text-xs font-medium text-slate-500">
                          +{order.items.length - 2} more products
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                      <div>
                        <p className="text-xs text-slate-500">
                          {order.itemCount} digital product
                          {order.itemCount === 1 ? '' : 's'}
                        </p>

                        <p className="mt-1 text-xl font-extrabold text-[#101b32]">
                          {formatCurrency(order.total, order.currency)}
                        </p>
                      </div>

                      <Link
                        href={`/dashboard/buyer/orders/${encodeURIComponent(order.id)}`}
                        className="inline-flex items-center justify-center rounded-xl bg-[#101b32] px-5 py-3 text-xs font-bold text-white transition hover:bg-teal-800"
                      >
                        View Details →
                      </Link>
                    </div>

                    {initialOrderNumber === order.orderNumber && (
                      <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                        This is your recently placed order.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </section>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-medium text-slate-500">
                  Page {pagination.page} of {pagination.totalPages}
                  {' · '}
                  {pagination.totalItems} Orders
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!pagination.hasPreviousPage}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ← Previous
                  </button>

                  <button
                    type="button"
                    disabled={!pagination.hasNextPage}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next →
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

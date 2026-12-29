'use client';

import { useEffect, useMemo, useState } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

interface SellerSummary {
  grossSales: number;
  platformCommission: number;
  netEarnings: number;
  totalOrders: number;
  itemsSold: number;
  currency: string;
}

interface MonthlySale {
  month: string;
  grossSales: number;
  platformCommission: number;
  netEarnings: number;
  orderCount: number;
  itemsSold: number;
}

interface BestSellingProduct {
  productId: string;
  productName: string;
  category: string;
  thumbnailUrl: string;
  unitsSold: number;
  grossSales: number;
  platformCommission: number;
  netEarnings: number;
}

interface SellerProductStats {
  totalProducts: number;
  pendingProducts: number;
  approvedProducts: number;
  rejectedProducts: number;
  archivedProducts: number;
  totalReviews: number;
  averageRating: number;
}

interface SellerOverview {
  productStats: SellerProductStats;
  summary: SellerSummary;
  monthly: MonthlySale[];
  bestSellingProducts: BestSellingProduct[];
  monthlyPeriod: {
    from: string;
    to: string;
  };
}

interface SellerSale {
  orderId: string;
  orderNumber: string;
  purchasedAt: string;
  productId: string;
  productName: string;
  category: string;
  thumbnailUrl: string;
  quantity: number;
  grossSale: number;
  platformCommission: number;
  netEarnings: number;
  currency: string;
  paymentProvider: string | null;
}

interface SellerSalesHistory {
  sales: SellerSale[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasPreviousPage: boolean;
    hasNextPage: boolean;
  };
}

async function fetchSellerApi<T>(
  path: string,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
    },
    signal,
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(
      payload?.message ?? 'Unable to retrieve Seller dashboard information.',
    );
  }

  return payload.data;
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(
    Number.isFinite(value) ? value : 0,
  );
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatMonth(value: string): string {
  const date = new Date(`${value}-01T00:00:00.000Z`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  }).format(date);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

function buildChartMonths(overview: SellerOverview) {
  const from = new Date(overview.monthlyPeriod.from);

  if (Number.isNaN(from.getTime())) {
    return overview.monthly.map(month => ({
      ...month,
      label: formatMonth(month.month),
    }));
  }

  const actualMonths = new Map(
    overview.monthly.map(month => [month.month, month]),
  );

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + index, 1),
    );

    const key = `${date.getUTCFullYear()}-${String(
      date.getUTCMonth() + 1,
    ).padStart(2, '0')}`;

    const actual = actualMonths.get(key);

    return {
      month: key,
      label: formatMonth(key),
      grossSales: actual?.grossSales ?? 0,
      platformCommission: actual?.platformCommission ?? 0,
      netEarnings: actual?.netEarnings ?? 0,
      orderCount: actual?.orderCount ?? 0,
      itemsSold: actual?.itemsSold ?? 0,
    };
  });
}

function SummaryCard({
  label,
  value,
  detail,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  accent: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full ${accent}`}
        />
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
    </article>
  );
}

function LoadingPanel() {
  return (
    <div
      aria-label="Loading seller sales information"
      className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-32 rounded-2xl border border-slate-200 bg-slate-100"
        />
      ))}
    </div>
  );
}

export default function SellerSalesDashboard() {
  const [overview, setOverview] = useState<SellerOverview | null>(null);
  const [salesHistory, setSalesHistory] =
    useState<SellerSalesHistory | null>(null);

  const [overviewLoading, setOverviewLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(true);

  const [overviewError, setOverviewError] = useState('');
  const [salesError, setSalesError] = useState('');

  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      setOverviewLoading(true);
      setOverviewError('');

      try {
        const result = await fetchSellerApi<SellerOverview>(
          '/api/dashboard/seller/overview',
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        setOverview(result);

        if (refreshKey > 0) {
          toast.success('Sales overview refreshed.');
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        const message = getErrorMessage(error);

        setOverviewError(message);
        toast.error('Could not load sales overview', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setOverviewLoading(false);
        }
      }
    }

    void loadOverview();

    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSalesHistory() {
      setSalesLoading(true);
      setSalesError('');

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: '10',
        });

        const result = await fetchSellerApi<SellerSalesHistory>(
          `/api/dashboard/seller/sales?${query.toString()}`,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        setSalesHistory(result);
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        const message = getErrorMessage(error);

        setSalesError(message);
        toast.error('Could not load sales history', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setSalesLoading(false);
        }
      }
    }

    void loadSalesHistory();

    return () => controller.abort();
  }, [page, refreshKey]);

  const chartMonths = useMemo(
    () => (overview ? buildChartMonths(overview) : []),
    [overview],
  );

  const maximumMonthlySales = Math.max(
    1,
    ...chartMonths.map(month => month.grossSales),
  );

  const isLoading = overviewLoading || salesLoading;

  function handleRefresh() {
    setRefreshKey(current => current + 1);
    toast.info('Refreshing Seller sales information...');
  }

  return (
    <section className="mb-10 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Seller workspace
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Sales &amp; Earnings
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Track your verified sales, platform commission and estimated
            earnings from completed customer payments.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-emerald-600 hover:text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">↻</span>
          Refresh data
        </button>
      </div>

      {overviewError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load your earnings overview.
          </p>

          <p className="mt-1 text-sm text-red-700">{overviewError}</p>

          <button
            type="button"
            onClick={handleRefresh}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : overviewLoading && !overview ? (
        <LoadingPanel />
      ) : overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Gross sales"
              value={formatMoney(overview.summary.grossSales)}
              detail="Total value of your verified paid items"
              accent="bg-blue-500"
            />

            <SummaryCard
              label="Platform commission"
              value={formatMoney(overview.summary.platformCommission)}
              detail="10% platform commission on paid sales"
              accent="bg-amber-500"
            />

            <SummaryCard
              label="Estimated earnings"
              value={formatMoney(overview.summary.netEarnings)}
              detail="Your 90% share before any payout"
              accent="bg-emerald-500"
            />

            <SummaryCard
              label="Paid orders"
              value={formatNumber(overview.summary.totalOrders)}
              detail={`${formatNumber(overview.summary.itemsSold)} items sold`}
              accent="bg-violet-500"
            />
          </div>

          <section className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">
                    Product portfolio
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Current status of your submitted products
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  {formatNumber(overview.productStats.totalProducts)} total
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Pending review',
                    value: overview.productStats.pendingProducts,
                    tone: 'text-amber-700',
                    background: 'bg-amber-50',
                  },
                  {
                    label: 'Approved',
                    value: overview.productStats.approvedProducts,
                    tone: 'text-emerald-700',
                    background: 'bg-emerald-50',
                  },
                  {
                    label: 'Rejected',
                    value: overview.productStats.rejectedProducts,
                    tone: 'text-red-700',
                    background: 'bg-red-50',
                  },
                  {
                    label: 'Archived',
                    value: overview.productStats.archivedProducts,
                    tone: 'text-slate-700',
                    background: 'bg-slate-100',
                  },
                ].map(item => (
                  <div
                    key={item.label}
                    className={'rounded-xl p-4 ' + item.background}
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      {item.label}
                    </p>

                    <p className={'mt-2 text-2xl font-bold ' + item.tone}>
                      {formatNumber(item.value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-sm font-medium text-slate-500">
                Average product rating
              </p>

              <div className="mt-3 flex items-end gap-2">
                <p className="text-4xl font-bold tracking-tight text-slate-950">
                  {overview.productStats.averageRating.toFixed(1)}
                </p>

                <p className="pb-1 text-sm font-semibold text-slate-400">
                  / 5
                </p>
              </div>

              <div className="mt-2 text-lg tracking-widest text-amber-500">
                {'★'.repeat(
                  Math.max(
                    0,
                    Math.min(
                      5,
                      Math.round(overview.productStats.averageRating),
                    ),
                  ),
                )}
                <span className="text-slate-200">
                  {'★'.repeat(
                    5 -
                    Math.max(
                      0,
                      Math.min(
                        5,
                        Math.round(overview.productStats.averageRating),
                      ),
                    ),
                  )}
                </span>
              </div>

              <p className="mt-3 text-xs leading-5 text-slate-500">
                Calculated across {formatNumber(overview.productStats.totalReviews)}
                {' '}recorded product reviews using review-weighted ratings.
              </p>
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">
                    Monthly sales
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Gross sales from the last 12 calendar months
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  USD
                </span>
              </div>

              {chartMonths.length > 0 &&
              chartMonths.some(month => month.grossSales > 0) ? (
                <div className="mt-7">
                  <div className="flex h-48 items-end gap-2 border-b border-slate-200 px-1 sm:gap-3">
                    {chartMonths.map(month => {
                      const height =
                        month.grossSales > 0
                          ? Math.max(
                              5,
                              (month.grossSales / maximumMonthlySales) * 100,
                            )
                          : 0;

                      return (
                        <div
                          key={month.month}
                          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                          title={`${month.label}: ${formatMoney(month.grossSales)}`}
                        >
                          <div className="mb-2 min-h-4 text-center text-[10px] font-medium text-slate-500">
                            {month.grossSales > 0
                              ? formatMoney(month.grossSales)
                              : ''}
                          </div>

                          <div className="flex h-[calc(100%-24px)] w-full items-end">
                            <div
                              className={`w-full rounded-t-md transition-all ${
                                month.grossSales > 0
                                  ? 'bg-emerald-600 hover:bg-emerald-700'
                                  : 'bg-slate-100'
                              }`}
                              style={{
                                height: `${height}%`,
                                minHeight:
                                  month.grossSales > 0 ? '5px' : '2px',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex gap-2 sm:gap-3">
                    {chartMonths.map(month => (
                      <span
                        key={month.month}
                        className="min-w-0 flex-1 truncate text-center text-[10px] text-slate-500"
                        title={month.label}
                      >
                        {month.label}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
                  <span
                    aria-hidden="true"
                    className="text-3xl text-slate-300"
                  >
                    ▥
                  </span>

                  <p className="mt-3 text-sm font-semibold text-slate-700">
                    No paid sales yet
                  </p>

                  <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">
                    Monthly sales will appear here after a customer&apos;s payment
                    has been verified and the order is completed.
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Best-selling products
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Ranked by paid units sold
                </p>
              </div>

              {overview.bestSellingProducts.length > 0 ? (
                <div className="mt-5 space-y-4">
                  {overview.bestSellingProducts.map((product, index) => (
                    <article
                      key={product.productId}
                      className="flex items-center gap-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-bold text-emerald-800">
                        {index + 1}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {product.productName}
                        </p>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          {product.category} ·{' '}
                          {formatNumber(product.unitsSold)} sold
                        </p>
                      </div>

                      <p className="shrink-0 text-sm font-bold text-slate-900">
                        {formatMoney(product.grossSales)}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-5 flex min-h-48 flex-col items-center justify-center rounded-xl bg-slate-50 px-4 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No best-selling products yet
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Your products will appear here when verified paid sales
                    are recorded.
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              Sales history
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Individual products from your verified paid orders
            </p>
          </div>

          {salesHistory ? (
            <span className="text-xs font-medium text-slate-500">
              {formatNumber(salesHistory.pagination.totalItems)} sale records
            </span>
          ) : null}
        </div>

        {salesError ? (
          <div role="alert" className="p-6 text-center">
            <p className="text-sm font-semibold text-red-700">
              {salesError}
            </p>

            <button
              type="button"
              onClick={handleRefresh}
              className="mt-3 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reload sales
            </button>
          </div>
        ) : salesLoading && !salesHistory ? (
          <div className="space-y-3 p-6">
            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
          </div>
        ) : salesHistory && salesHistory.sales.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold sm:px-6">
                      Product / Order
                    </th>
                    <th className="px-4 py-4 font-semibold">Date</th>
                    <th className="px-4 py-4 text-right font-semibold">
                      Gross
                    </th>
                    <th className="px-4 py-4 text-right font-semibold">
                      Commission
                    </th>
                    <th className="px-5 py-4 text-right font-semibold sm:px-6">
                      Your earnings
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {salesHistory.sales.map(sale => (
                    <tr
                      key={`${sale.orderId}-${sale.productId}`}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="max-w-xs px-5 py-4 sm:px-6">
                        <p className="truncate font-semibold text-slate-800">
                          {sale.productName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {sale.orderNumber} · Qty {sale.quantity}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                        {formatDate(sale.purchasedAt)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right font-medium text-slate-700">
                        {formatMoney(sale.grossSale)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-right text-amber-700">
                        {formatMoney(sale.platformCommission)}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-emerald-700 sm:px-6">
                        {formatMoney(sale.netEarnings)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <p className="text-xs text-slate-500">
                Page {salesHistory.pagination.page} of{' '}
                {salesHistory.pagination.totalPages}
                {' · '}
                {formatNumber(salesHistory.pagination.totalItems)} total
                records
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage(current => Math.max(1, current - 1))}
                  disabled={
                    salesLoading ||
                    !salesHistory.pagination.hasPreviousPage
                  }
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  onClick={() => setPage(current => current + 1)}
                  disabled={
                    salesLoading ||
                    !salesHistory.pagination.hasNextPage
                  }
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        ) : salesHistory ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No paid sales recorded yet
            </p>

            <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-slate-500">
              Pending, failed, expired and payment-review orders are not
              included in sales history. Completed verified payments will
              appear here automatically.
            </p>
          </div>
        ) : null}
      </section>

      <p className="text-xs leading-5 text-slate-500">
        Earnings shown here are calculated from verified paid order records.
        They represent your estimated share after the platform commission,
        not a record of completed payouts. Refunded orders are excluded.
      </p>
    </section>
  );
}

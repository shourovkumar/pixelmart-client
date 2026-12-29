'use client';

import { useEffect, useState } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

interface AdminOverview {
  users: {
    total: number;
    buyers: number;
    sellers: number;
    admins: number;
    blocked: number;
  };
  products: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    archived: number;
  };
  orders: {
    total: number;
    completed: number;
    paid: number;
    pendingPayments: number;
    reviewRequiredPayments: number;
    failedPayments: number;
    refunded: number;
  };
  revenue: {
    grossRevenue: number;
    platformCommission: number;
    sellerEarnings: number;
    paidOrders: number;
    currency: string;
  };
  monthlyRevenue: Array<{
    month: string;
    grossRevenue: number;
    platformCommission: number;
    sellerEarnings: number;
    paidOrders: number;
  }>;
  monthlyRegistrations: Array<{
    month: string;
    registrations: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    productCount: number;
  }>;
  bestSellingProducts: Array<{
    productId: string;
    productName: string;
    category: string;
    thumbnailUrl: string;
    unitsSold: number;
    grossSales: number;
    platformCommission: number;
    sellerEarnings: number;
  }>;
  monthlyPeriod: {
    from: string;
    to: string;
  };
}

async function fetchAdminOverview(signal: AbortSignal): Promise<AdminOverview> {
  const response = await fetch(
    `${API_BASE_URL}/api/admin/dashboard/overview`,
    {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
      },
      signal,
    },
  );

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<AdminOverview>
    | null;

  if (!response.ok || !payload?.success || !payload.data) {
    throw new Error(
      payload?.message ?? 'Unable to load Admin dashboard information.',
    );
  }

  return payload.data;
}

function money(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function number(value: number): string {
  return new Intl.NumberFormat('en-US').format(
    Number.isFinite(value) ? value : 0,
  );
}

function monthLabel(value: string): string {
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

function buildMonths(overview: AdminOverview) {
  const from = new Date(overview.monthlyPeriod.from);

  if (Number.isNaN(from.getTime())) {
    return overview.monthlyRevenue.map(item => ({
      ...item,
      label: monthLabel(item.month),
    }));
  }

  const actualMonths = new Map(
    overview.monthlyRevenue.map(item => [item.month, item]),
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
      label: monthLabel(key),
      grossRevenue: actual?.grossRevenue ?? 0,
      platformCommission: actual?.platformCommission ?? 0,
      sellerEarnings: actual?.sellerEarnings ?? 0,
      paidOrders: actual?.paidOrders ?? 0,
    };
  });
}

function buildRegistrationMonths(overview: AdminOverview) {
  const from = new Date(overview.monthlyPeriod.from);

  if (Number.isNaN(from.getTime())) {
    return overview.monthlyRegistrations.map(item => ({
      ...item,
      label: monthLabel(item.month),
    }));
  }

  const actualMonths = new Map(
    overview.monthlyRegistrations.map(item => [
      item.month,
      item,
    ]),
  );

  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      Date.UTC(
        from.getUTCFullYear(),
        from.getUTCMonth() + index,
        1,
      ),
    );

    const key = date.getUTCFullYear() + '-' +
      String(date.getUTCMonth() + 1).padStart(2, '0');

    const actual = actualMonths.get(key);

    return {
      month: key,
      label: monthLabel(key),
      registrations: actual?.registrations ?? 0,
    };
  });
}

function MetricCard({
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

function BreakdownRow({
  label,
  value,
  tone = 'text-slate-700',
}: {
  label: string;
  value: number;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <span className="text-sm text-slate-600">{label}</span>
      <span className={`text-sm font-semibold tabular-nums ${tone}`}>
        {number(value)}
      </span>
    </div>
  );
}

function LoadingOverview() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl border border-slate-200 bg-slate-100"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="h-72 rounded-2xl bg-slate-100" />
        <div className="h-72 rounded-2xl bg-slate-100" />
      </div>
    </div>
  );
}

export default function AdminDashboardOverview() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOverview() {
      setLoading(true);
      setError('');

      try {
        const data = await fetchAdminOverview(controller.signal);

        if (controller.signal.aborted) {
          return;
        }

        setOverview(data);

        if (refreshKey > 0) {
          toast.success('Admin overview refreshed.');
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
            : 'Something went wrong. Please try again.';

        setError(message);
        toast.error('Could not load Admin overview', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadOverview();

    return () => controller.abort();
  }, [refreshKey]);

  const chartMonths = overview ? buildMonths(overview) : [];
  const maxRevenue = Math.max(
    1,
    ...chartMonths.map(item => item.grossRevenue),
  );

  const registrationMonths = overview
    ? buildRegistrationMonths(overview)
    : [];

  const maxRegistrations = Math.max(
    1,
    ...registrationMonths.map(item => item.registrations),
  );

  const maxCategoryProducts = Math.max(
    1,
    ...(overview?.categoryDistribution.map(
      item => item.productCount,
    ) ?? []),
  );

  function refresh() {
    setRefreshKey(current => current + 1);
    toast.info('Refreshing Admin dashboard...');
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
            Marketplace control center
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Admin Overview
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Monitor marketplace activity, verified revenue, users, products
            and payments using live database statistics.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-600 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">↻</span>
          Refresh overview
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load Admin dashboard.
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : loading && !overview ? (
        <LoadingOverview />
      ) : overview ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Marketplace revenue"
              value={money(overview.revenue.grossRevenue)}
              detail={`${number(overview.revenue.paidOrders)} verified paid orders`}
              accent="bg-blue-500"
            />
            <MetricCard
              label="Platform commission"
              value={money(overview.revenue.platformCommission)}
              detail="Commission from verified paid orders"
              accent="bg-emerald-500"
            />
            <MetricCard
              label="Seller earnings"
              value={money(overview.revenue.sellerEarnings)}
              detail="Seller share of verified paid orders"
              accent="bg-violet-500"
            />
            <MetricCard
              label="Registered users"
              value={number(overview.users.total)}
              detail={`${number(overview.users.sellers)} sellers · ${number(overview.users.buyers)} buyers`}
              accent="bg-amber-500"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">
                    Marketplace revenue
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Gross verified revenue · Last 12 calendar months
                  </p>
                </div>
                <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                  USD
                </span>
              </div>

              {chartMonths.some(item => item.grossRevenue > 0) ? (
                <>
                  <div className="mt-7 flex h-48 items-end gap-2 border-b border-slate-200 px-1 sm:gap-3">
                    {chartMonths.map(item => {
                      const height =
                        item.grossRevenue > 0
                          ? Math.max(
                              5,
                              (item.grossRevenue / maxRevenue) * 100,
                            )
                          : 0;

                      return (
                        <div
                          key={item.month}
                          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                          title={`${item.label}: ${money(item.grossRevenue)}`}
                        >
                          <span className="mb-2 min-h-4 text-center text-[10px] font-medium text-slate-500">
                            {item.grossRevenue > 0
                              ? money(item.grossRevenue)
                              : ''}
                          </span>
                          <div className="flex h-[calc(100%-24px)] w-full items-end">
                            <div
                              className={`w-full rounded-t-md ${
                                item.grossRevenue > 0
                                  ? 'bg-violet-600'
                                  : 'bg-slate-100'
                              }`}
                              style={{
                                height: `${height}%`,
                                minHeight:
                                  item.grossRevenue > 0 ? '5px' : '2px',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex gap-2 sm:gap-3">
                    {chartMonths.map(item => (
                      <span
                        key={item.month}
                        title={item.label}
                        className="min-w-0 flex-1 truncate text-center text-[10px] text-slate-500"
                      >
                        {item.label}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mt-6 flex min-h-48 flex-col items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No verified revenue yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Revenue will appear after payment verification.
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-slate-950">
                User accounts
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Current registered account breakdown
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                <BreakdownRow label="Buyers" value={overview.users.buyers} />
                <BreakdownRow label="Sellers" value={overview.users.sellers} />
                <BreakdownRow label="Admins" value={overview.users.admins} />
                <BreakdownRow
                  label="Blocked accounts"
                  value={overview.users.blocked}
                  tone={overview.users.blocked > 0 ? 'text-red-700' : undefined}
                />
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-slate-600">
                    Total registered users
                  </span>
                  <span className="text-xl font-bold text-slate-950">
                    {number(overview.users.total)}
                  </span>
                </div>
              </div>
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-slate-950">
                User registrations
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                New accounts created during the last 12 calendar months
              </p>

              {registrationMonths.some(item => item.registrations > 0) ? (
                <>
                  <div className="mt-7 flex h-48 items-end gap-2 border-b border-slate-200 px-1 sm:gap-3">
                    {registrationMonths.map(item => {
                      const height = item.registrations > 0
                        ? Math.max(
                            5,
                            (item.registrations / maxRegistrations) * 100,
                          )
                        : 0;

                      return (
                        <div
                          key={item.month}
                          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                          title={item.label + ': ' + number(item.registrations) + ' registrations'}
                        >
                          <span className="mb-2 min-h-4 text-center text-[10px] font-medium text-slate-500">
                            {item.registrations > 0
                              ? number(item.registrations)
                              : ''}
                          </span>

                          <div className="flex h-[calc(100%-24px)] w-full items-end">
                            <div
                              className={
                                'w-full rounded-t-md ' +
                                (item.registrations > 0
                                  ? 'bg-blue-600'
                                  : 'bg-slate-100')
                              }
                              style={{
                                height: height + '%',
                                minHeight: item.registrations > 0
                                  ? '5px'
                                  : '2px',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex gap-2 sm:gap-3">
                    {registrationMonths.map(item => (
                      <span
                        key={item.month}
                        title={item.label}
                        className="min-w-0 flex-1 truncate text-center text-[10px] text-slate-500"
                      >
                        {item.label}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mt-6 flex min-h-48 items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
                  <p className="text-sm text-slate-500">
                    No registration activity recorded in this period.
                  </p>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-bold text-slate-950">
                Product category distribution
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Approved marketplace products by category
              </p>

              {overview.categoryDistribution.length > 0 ? (
                <div className="mt-6 space-y-5">
                  {overview.categoryDistribution.map(item => (
                    <div key={item.category}>
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-slate-700">
                          {item.category}
                        </p>

                        <p className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                          {number(item.productCount)}
                        </p>
                      </div>

                      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-violet-600 transition-all"
                          style={{
                            width:
                              (item.productCount / maxCategoryProducts) * 100 +
                              '%',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 flex min-h-48 items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
                  <p className="text-sm text-slate-500">
                    No approved products are available for category analysis.
                  </p>
                </div>
              )}

              <p className="mt-5 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                Pending, rejected and archived products are excluded.
              </p>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-950">Product moderation</h2>
              <p className="mt-1 text-sm text-slate-500">
                {number(overview.products.total)} submitted products
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                <BreakdownRow
                  label="Pending review"
                  value={overview.products.pending}
                  tone={
                    overview.products.pending > 0
                      ? 'text-amber-700'
                      : undefined
                  }
                />
                <BreakdownRow
                  label="Approved"
                  value={overview.products.approved}
                  tone="text-emerald-700"
                />
                <BreakdownRow
                  label="Rejected"
                  value={overview.products.rejected}
                  tone="text-red-700"
                />
                <BreakdownRow
                  label="Archived"
                  value={overview.products.archived}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-950">Order &amp; payments</h2>
              <p className="mt-1 text-sm text-slate-500">
                {number(overview.orders.total)} total orders
              </p>
              <div className="mt-4 divide-y divide-slate-100">
                <BreakdownRow
                  label="Paid"
                  value={overview.orders.paid}
                  tone="text-emerald-700"
                />
                <BreakdownRow
                  label="Completed"
                  value={overview.orders.completed}
                />
                <BreakdownRow
                  label="Awaiting payment"
                  value={overview.orders.pendingPayments}
                />
                <BreakdownRow
                  label="Payment review required"
                  value={overview.orders.reviewRequiredPayments}
                  tone={
                    overview.orders.reviewRequiredPayments > 0
                      ? 'text-amber-700'
                      : undefined
                  }
                />
                <BreakdownRow
                  label="Failed"
                  value={overview.orders.failedPayments}
                  tone="text-red-700"
                />
                <BreakdownRow
                  label="Refunded"
                  value={overview.orders.refunded}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-950">
                Best-selling products
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Ranked by verified paid units
              </p>

              {overview.bestSellingProducts.length > 0 ? (
                <div className="mt-4 space-y-4">
                  {overview.bestSellingProducts.map((product, index) => (
                    <article
                      key={product.productId}
                      className="flex items-center gap-3"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-sm font-bold text-violet-800">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {product.productName}
                        </p>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {product.category} · {number(product.unitsSold)} sold
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-slate-900">
                        {money(product.grossSales)}
                      </span>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                  No paid product sales yet.
                </p>
              )}
            </section>
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Revenue and best-selling product statistics include verified paid
            orders only. Refunded orders are excluded from revenue. Seller
            earnings shown here are the recorded seller share, not a record
            of payouts already completed.
          </p>
        </>
      ) : null}
    </section>
  );
}

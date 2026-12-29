'use client';

import Link from 'next/link';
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

interface BuyerDashboardData {
  summary: {
    totalPurchases: number;
    totalSpent: number;
    itemsPurchased: number;
    downloadLinksIssued: number;
    totalReviews: number;
    currency: string;
  };

  recentPurchases: Array<{
    orderId: string;
    orderNumber: string;
    total: number;
    currency: string;
    itemCount: number;
    purchasedAt: string;
    productNames: string[];
  }>;

  recentDownloads: Array<{
    orderNumber: string;
    productName: string;
    fileName: string;
    createdAt: string;
  }>;

  downloadMetricDescription: string;
}

function formatMoney(value: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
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
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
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
          className={'h-2.5 w-2.5 rounded-full ' + accent}
        />
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-slate-500">
        {detail}
      </p>
    </article>
  );
}

export default function BuyerDashboardAnalytics() {
  const [data, setData] = useState<BuyerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAnalytics() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          API_BASE_URL + '/api/dashboard/buyer/overview',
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

        const result = (
          await response.json().catch(() => null)
        ) as ApiResponse<BuyerDashboardData> | null;

        if (!response.ok || !result?.success || !result.data) {
          throw new Error(
            result?.message ?? 'Unable to load Buyer dashboard statistics.',
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        setData(result.data);

        if (refreshKey > 0) {
          toast.success('Buyer dashboard refreshed.');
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
            : 'Something went wrong while loading your statistics.';

        setError(message);

        toast.error('Could not load Buyer statistics', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAnalytics();

    return () => controller.abort();
  }, [refreshKey]);

  function refresh() {
    setRefreshKey(value => value + 1);
    toast.info('Refreshing Buyer dashboard...');
  }

  return (
    <section
      aria-labelledby="buyer-analytics-title"
      className="space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
            Your marketplace activity
          </p>

          <h2
            id="buyer-analytics-title"
            className="mt-2 text-2xl font-bold tracking-tight text-slate-950"
          >
            Purchase Overview
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Your verified purchases, spending, reviews and recent download activity.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          ↻ Refresh statistics
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load your purchase statistics.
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
      ) : loading && !data ? (
        <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-32 rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label="Total purchases"
              value={formatNumber(data.summary.totalPurchases)}
              detail="Successfully paid and completed orders"
              accent="bg-teal-500"
            />

            <MetricCard
              label="Total spent"
              value={formatMoney(data.summary.totalSpent, data.summary.currency)}
              detail="Verified completed purchase value"
              accent="bg-blue-500"
            />

            <MetricCard
              label="Items purchased"
              value={formatNumber(data.summary.itemsPurchased)}
              detail="Digital products in paid orders"
              accent="bg-violet-500"
            />

            <MetricCard
              label="Download links issued"
              value={formatNumber(data.summary.downloadLinksIssued)}
              detail="Successfully generated private download links"
              accent="bg-emerald-500"
            />

            <MetricCard
              label="My reviews"
              value={formatNumber(data.summary.totalReviews)}
              detail="Your submitted product reviews"
              accent="bg-amber-500"
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">
                    Recent purchases
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Your latest verified completed orders
                  </p>
                </div>

                <Link
                  href="/dashboard/buyer/orders"
                  className="shrink-0 text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  View all →
                </Link>
              </div>

              {data.recentPurchases.length > 0 ? (
                <div className="mt-5 divide-y divide-slate-100">
                  {data.recentPurchases.map(purchase => (
                    <article
                      key={purchase.orderId}
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <Link
                          href={
                            '/dashboard/buyer/orders/' +
                            encodeURIComponent(purchase.orderId)
                          }
                          className="text-sm font-bold text-slate-800 hover:text-teal-700"
                        >
                          {purchase.orderNumber}
                        </Link>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {purchase.productNames.length > 0
                            ? purchase.productNames.join(' · ')
                            : 'Purchased digital products'}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(purchase.purchasedAt)} · {purchase.itemCount} items
                        </p>
                      </div>

                      <p className="shrink-0 text-sm font-bold text-slate-950">
                        {formatMoney(purchase.total, purchase.currency)}
                      </p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl bg-slate-50 px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No completed purchases yet
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Successfully paid orders will appear here.
                  </p>

                  <Link
                    href="/products"
                    className="mt-4 inline-flex rounded-lg bg-[#101b32] px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Explore Products
                  </Link>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div>
                <h3 className="text-lg font-bold text-slate-950">
                  Recent download activity
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Latest successfully generated private download links
                </p>
              </div>

              {data.recentDownloads.length > 0 ? (
                <div className="mt-5 divide-y divide-slate-100">
                  {data.recentDownloads.map((download, index) => (
                    <article
                      key={
                        download.orderNumber +
                        '-' +
                        download.fileName +
                        '-' +
                        index
                      }
                      className="flex items-start gap-3 py-4 first:pt-0"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">
                        ↓
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {download.productName}
                        </p>

                        <p className="mt-1 break-all text-xs text-slate-500">
                          {download.fileName}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {download.orderNumber} · {formatDate(download.createdAt)}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl bg-slate-50 px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    No download links recorded yet
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    New download activity will appear after you request a
                    private download link from a completed purchase.
                  </p>
                </div>
              )}

              <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-5 text-slate-400">
                {data.downloadMetricDescription}
              </p>
            </section>
          </div>
        </>
      ) : null}
    </section>
  );
}

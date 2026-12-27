'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import type { BuyerOrder } from './order-types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface BuyerOrderDetailsResponse {
  success?: boolean;
  message?: string;
  data?: {
    order?: BuyerOrder;
  };
}

interface BuyerProductDownloadResponse {
  success?: boolean;
  message?: string;
  data?: {
    downloadUrl?: string;
    expiresInSeconds?: number;
    fileName?: string;
    contentType?: string;
    sizeBytes?: number;
  };
}

function formatCurrency(value: number, currency: string): string {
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
    dateStyle: 'long',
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
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';

    case 'pending':
      return 'border-amber-200 bg-amber-50 text-amber-800';

    case 'review_required':
      return 'border-violet-200 bg-violet-50 text-violet-700';

    case 'expired':
      return 'border-slate-200 bg-slate-100 text-slate-600';

    case 'failed':
    case 'cancelled':
      return 'border-rose-200 bg-rose-50 text-rose-700';

    case 'refunded':
      return 'border-blue-200 bg-blue-50 text-blue-700';

    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

function DetailsLoadingState() {
  return (
    <main className="min-h-[60vh] bg-[#f4f6fa] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl animate-pulse space-y-6">
        <div className="h-4 w-36 rounded bg-slate-200" />
        <div className="h-32 rounded-3xl bg-slate-200" />

        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="h-80 rounded-2xl bg-slate-200" />
          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

function DetailsErrorState({
  message,
  notFound = false,
  onRetry,
}: {
  message: string;
  notFound?: boolean;
  onRetry: () => void;
}) {
  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-[#f4f6fa] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl font-bold text-rose-600">
          !
        </div>

        <h1 className="mt-5 text-xl font-bold text-[#101b32]">
          {notFound ? 'Order Not Found' : 'Unable to Load Order'}
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          {message}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          {!notFound && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              Try Again
            </button>
          )}

          <Link
            href="/dashboard/buyer/orders"
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-[#101b32] transition hover:bg-teal-50"
          >
            Back to My Orders
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function BuyerOrderDetails() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();

  const orderId = params.orderId;

  const [order, setOrder] = useState<BuyerOrder | null>(null);

  const [status, setStatus] = useState<
    'loading' | 'ready' | 'error' | 'not-found'
  >('loading');

  const [error, setError] = useState('');

  const [retryKey, setRetryKey] = useState(0);

  // Track the Product currently being downloaded.
  const [downloadingProductId, setDownloadingProductId] =
    useState<string | null>(null);

  // Keep download errors separate for each purchased Product.
  const [downloadErrors, setDownloadErrors] =
    useState<Record<string, string>>({});

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      setStatus('loading');
      setError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}`,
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
          .catch(() => null)) as BuyerOrderDetailsResponse | null;

        if (response.status === 401) {
          router.replace(
            `/login?callbackURL=${encodeURIComponent(
              `/dashboard/buyer/orders/${orderId}`,
            )}`,
          );
          return;
        }

        if (response.status === 404) {
          setStatus('not-found');
          setError(
            payload?.message || 'This Order could not be found.',
          );
          return;
        }

        if (
          !response.ok ||
          !payload?.success ||
          !payload.data?.order
        ) {
          throw new Error(
            payload?.message || 'Unable to retrieve Order details.',
          );
        }

        setOrder(payload.data.order);
        setDownloadErrors({});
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
            : 'Something went wrong while loading this Order.',
        );

        setStatus('error');
      }
    }

    if (orderId) {
      void loadOrder();
    }

    return () => {
      controller.abort();
    };
  }, [orderId, retryKey, router]);

  function handleRetry() {
    setRetryKey((current) => current + 1);
  }

  // Request a short-lived private download URL.
  // Authorization is always checked again by the Backend.
  async function handleProductDownload(productId: string) {
    if (
      !order ||
      order.paymentStatus !== 'paid' ||
      order.orderStatus !== 'completed'
    ) {
      return;
    }

    if (downloadingProductId !== null) {
      return;
    }

    setDownloadErrors((current) => {
      const updated = { ...current };
      delete updated[productId];
      return updated;
    });

    setDownloadingProductId(productId);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/orders/${encodeURIComponent(order.id)}/items/${encodeURIComponent(productId)}/download`,
        {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const payload = (await response
        .json()
        .catch(() => null)) as BuyerProductDownloadResponse | null;

      if (response.status === 401) {
        router.replace(
          `/login?callbackURL=${encodeURIComponent(
            `/dashboard/buyer/orders/${order.id}`,
          )}`,
        );
        return;
      }

      if (
        !response.ok ||
        !payload?.success ||
        !payload.data?.downloadUrl
      ) {
        throw new Error(
          payload?.message ||
            'Unable to generate your Product download link.',
        );
      }

      // Only allow secure HTTPS Storage URLs.
      // The Storage URL itself is supplied by the Backend.
      let downloadUrl: URL;

      try {
        downloadUrl = new URL(payload.data.downloadUrl);
      } catch {
        throw new Error('The server returned an invalid download link.');
      }

      if (downloadUrl.protocol !== 'https:') {
        throw new Error('The download link is not secure. Download was blocked.');
      }

      // Use a temporary anchor to open the signed download URL.
      // No private Storage Key is exposed to the browser.
      const anchor = document.createElement('a');

      anchor.href = downloadUrl.toString();
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';

      document.body.appendChild(anchor);

      try {
        anchor.click();
      } finally {
        anchor.remove();
      }
    } catch (requestError) {
      setDownloadErrors((current) => ({
        ...current,
        [productId]:
          requestError instanceof Error
            ? requestError.message
            : 'Something went wrong while preparing your download.',
      }));
    } finally {
      setDownloadingProductId(null);
    }
  }

  if (status === 'loading') {
    return <DetailsLoadingState />;
  }

  if (status === 'not-found') {
    return (
      <DetailsErrorState
        message={error}
        notFound
        onRetry={handleRetry}
      />
    );
  }

  if (status === 'error' || !order) {
    return (
      <DetailsErrorState
        message={error || 'Unable to retrieve this Order.'}
        onRetry={handleRetry}
      />
    );
  }

  // Both states must match before the Download UI is enabled.
  const canDownload =
    order.paymentStatus === 'paid' &&
    order.orderStatus === 'completed';

  const fullyRefunded =
    order.paymentStatus === 'refunded' ||
    order.orderStatus === 'refunded';

  return (
    <main className="min-h-[60vh] bg-[#f4f6fa] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Breadcrumb */}
        <Link
          href="/dashboard/buyer/orders"
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 transition hover:text-teal-900"
        >
          ← Back to My Orders
        </Link>

        {/* Order Heading */}
        <section className="mt-7 rounded-3xl bg-[#101b32] px-6 py-8 text-white shadow-sm sm:px-9 sm:py-10">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            Order Details
          </p>

          <h1 className="mt-3 break-all text-2xl font-extrabold sm:text-3xl">
            {order.orderNumber}
          </h1>

          <p className="mt-3 text-sm text-slate-300">
            Placed on {formatDate(order.createdAt)}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <span
              className={`rounded-full border px-4 py-2 text-xs font-bold ${getOrderStatusStyle(order.orderStatus)}`}
            >
              {formatStatus(order.orderStatus)}
            </span>

            <span
              className={`rounded-full border px-4 py-2 text-xs font-bold ${getPaymentStatusStyle(order.paymentStatus)}`}
            >
              Payment: {formatStatus(order.paymentStatus)}
            </span>
          </div>
        </section>

        <div className="mt-8 grid items-start gap-7 lg:grid-cols-[1fr_340px]">
          {/* Purchased Products */}
          <section className="min-w-0">
            <div className="mb-5">
              <h2 className="text-xl font-extrabold text-[#101b32]">
                Purchased Products
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {order.itemCount} digital product
                {order.itemCount === 1 ? '' : 's'} in this Order.
              </p>
            </div>

            <div className="space-y-4">
              {order.items.map((item, index) => {
                const isDownloading =
                  downloadingProductId === item.productId;

                const downloadError =
                  downloadErrors[item.productId];

                return (
                  <article
                    key={`${item.productId}-${index}`}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-40">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.productName}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-3xl text-slate-300">
                            ◇
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
                              {item.category}
                            </span>

                            <span className="text-[10px] font-bold uppercase text-slate-400">
                              {item.fileType}
                            </span>
                          </div>

                          <h3 className="mt-3 text-base font-bold leading-snug text-[#101b32]">
                            {item.productName}
                          </h3>

                          <p className="mt-2 text-xs leading-6 text-slate-500">
                            {item.shortDescription}
                          </p>

                          <p className="mt-2 text-xs text-slate-400">
                            Seller: {item.seller.name}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                          <p className="text-xs text-slate-500">
                            Quantity: {item.quantity}
                          </p>

                          <div className="text-right">
                            {item.discountUnitPrice !== null &&
                              item.discountUnitPrice < item.regularUnitPrice && (
                                <p className="text-xs text-slate-400 line-through">
                                  {formatCurrency(
                                    item.regularUnitPrice,
                                    order.currency,
                                  )}
                                </p>
                              )}

                            <p className="text-base font-extrabold text-[#101b32]">
                              {formatCurrency(
                                item.lineTotal,
                                order.currency,
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Purchase-authorized Download */}
                    <div className="mt-4 border-t border-slate-100 pt-4">
                      {canDownload ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              void handleProductDownload(item.productId)
                            }
                            disabled={downloadingProductId !== null}
                            aria-busy={isDownloading}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                          >
                            {isDownloading ? (
                              <>
                                <svg
                                  className="h-4 w-4 animate-spin"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  aria-hidden="true"
                                >
                                  <circle
                                    cx="12"
                                    cy="12"
                                    r="9"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    opacity="0.25"
                                  />
                                  <path
                                    d="M21 12a9 9 0 0 0-9-9"
                                    stroke="currentColor"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                  />
                                </svg>

                                Preparing Download...
                              </>
                            ) : (
                              <>
                                <span aria-hidden="true">↓</span>
                                Download Product
                              </>
                            )}
                          </button>

                          <p className="mt-2 text-xs leading-5 text-slate-400">
                            Your purchase is verified securely before a temporary
                            private download link is generated.
                          </p>

                          {downloadError && (
                            <div
                              role="alert"
                              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3"
                            >
                              <p className="text-sm leading-6 text-rose-800">
                                {downloadError}
                              </p>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleProductDownload(item.productId)
                                }
                                disabled={downloadingProductId !== null}
                                className="mt-2 text-xs font-bold text-rose-800 underline disabled:opacity-50"
                              >
                                Try Download Again
                              </button>
                            </div>
                          )}
                        </>
                      ) : fullyRefunded ? (
                        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                          <p className="text-sm font-bold text-blue-900">
                            Download Access Revoked
                          </p>

                          <p className="mt-1 text-xs leading-6 text-blue-800">
                            This Order has been fully refunded. Product downloads
                            are no longer available.
                          </p>
                        </div>
                      ) : order.paymentStatus === 'review_required' ? (
                        <div className="rounded-xl border border-violet-200 bg-violet-50 p-4">
                          <p className="text-sm font-bold text-violet-900">
                            Payment Under Review
                          </p>

                          <p className="mt-1 text-xs leading-6 text-violet-800">
                            Downloads are temporarily unavailable while the
                            Payment is being reviewed.
                          </p>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                          <p className="text-sm font-bold text-amber-900">
                            Download Not Available Yet
                          </p>

                          <p className="mt-1 text-xs leading-6 text-amber-800">
                            Complete and verify the payment for this Order to
                            unlock your purchased Product downloads.
                          </p>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Order Summary */}
          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
              Payment Summary
            </p>

            <h2 className="mt-2 text-xl font-extrabold text-[#101b32]">
              Order Summary
            </h2>

            <div className="mt-6 space-y-4 border-b border-slate-100 pb-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Products
                </span>

                <span className="font-semibold text-slate-800">
                  {order.itemCount}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Subtotal
                </span>

                <span className="font-semibold text-slate-800">
                  {formatCurrency(order.subtotal, order.currency)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 py-5">
              <span className="font-bold text-[#101b32]">
                Total
              </span>

              <span className="text-2xl font-extrabold text-[#101b32]">
                {formatCurrency(order.total, order.currency)}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-[#101b32]">
                Payment Information
              </p>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                Current payment status:{' '}
                <span className="font-bold text-[#101b32]">
                  {formatStatus(order.paymentStatus)}
                </span>
              </p>
            </div>

            {order.orderStatus === 'pending_payment' &&
              order.paymentStatus === 'pending' && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-bold text-amber-900">
                    Payment Pending
                  </p>

                  <p className="mt-2 text-xs leading-6 text-amber-800">
                    This Order is awaiting payment. Complete the secure payment form
                    below to open the SSLCOMMERZ hosted checkout. Your Order
                    will be marked as paid only after server-side verification.
                  </p>

                  <p className="mt-3 text-xs font-semibold text-amber-900">
                    Order expires: {formatDate(order.expiresAt)}
                  </p>
                </div>
              )}

            {order.paymentStatus === 'review_required' && (
              <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50 p-4">
                <p className="text-xs font-bold text-violet-900">
                  Payment Under Review
                </p>

                <p className="mt-2 text-xs leading-6 text-violet-800">
                  SSLCOMMERZ has reported a transaction that needs
                  additional verification. Your digital purchase remains
                  unavailable while this review is pending. Please do not
                  make another payment for this Order.
                </p>
              </div>
            )}

            {(order.orderStatus === 'expired' ||
              order.paymentStatus === 'expired') &&
              order.paymentStatus !== 'review_required' && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold text-slate-800">
                    Payment Window Expired
                  </p>

                  <p className="mt-2 text-xs leading-6 text-slate-600">
                    The payment window for this Order has ended.
                    This Order can no longer be paid. Return to your
                    Cart to start a new Checkout.
                  </p>

                  <Link
                    href="/cart"
                    className="mt-3 inline-flex rounded-lg bg-[#101b32] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-teal-800"
                  >
                    Return to Cart →
                  </Link>
                </div>
              )}

            {fullyRefunded && (
              <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-xs font-bold text-blue-900">
                  Order Fully Refunded
                </p>

                <p className="mt-2 text-xs leading-6 text-blue-800">
                  The full refund has been confirmed. Access to purchased
                  digital downloads has been revoked.
                </p>
              </div>
            )}

            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="text-[11px] leading-6 text-slate-400">
                This Order summary reflects the product and pricing
                information recorded when the Order was created.
              </p>
            </div>
          </aside>
        </div>

        {/* Footer Action */}
        <div className="mt-8">
          <Link
            href="/dashboard/buyer/orders"
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50"
          >
            ← Return to My Orders
          </Link>
        </div>
      </div>
    </main>
  );
}

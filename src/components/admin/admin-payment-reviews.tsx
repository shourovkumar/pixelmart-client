'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000').replace(
  /\/$/,
  '',
);

const PAGE_SIZE = 10;

type PaymentReviewStatus =
  | 'initiating'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'review_required';

type StatusFilter = 'review_required' | 'all';

type RiskLevel = 0 | 1 | null;

type VerificationMethod = 'gateway_portal' | 'merchant_support' | 'buyer_confirmation' | 'other';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface PaymentAttempt {
  id: string;
  orderId: string;
  orderNumber: string;
  buyerId: string;
  provider: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: PaymentReviewStatus;
  validationId: string | null;
  bankTransactionId: string | null;
  gatewayStatus: string | null;
  riskLevel: RiskLevel;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  paidAt: string | null;
}

interface QueueOrderSummary {
  buyerName: string;
  buyerEmail: string;
  orderStatus: string;
  paymentStatus: string;
  total: number;
  currency: string;
}

interface QueueItem extends PaymentAttempt {
  order: QueueOrderSummary | null;
}

interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

interface PaymentReviewQueueData {
  items: QueueItem[];
  pagination: Pagination;
}

interface OrderItem {
  productId: string;
  productName: string;
  category: string;
  thumbnailUrl: string;
  sellerName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

interface AdminOrderDetails {
  id: string;
  orderNumber: string;
  buyer: {
    userId: string;
    name: string;
    email: string;
  };
  items: OrderItem[];
  itemCount: number;
  currency: string;
  subtotal: number;
  total: number;
  orderStatus: string;
  paymentStatus: string;
  payment: {
    provider: string | null;
    transactionId: string | null;
    paidAt: string | null;
  };
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

interface AuditEntry {
  id: string;
  attemptId: string;
  orderId: string;
  transactionId: string;
  adminId: string;
  action: string;
  note: string | null;
  gatewayStatus: string | null;
  validationId: string | null;
  riskLevel: RiskLevel;
  refundReferenceId: string | null;
  refundTransactionId: string | null;
  createdAt: string;
}

interface PaymentReviewDetailsData {
  attempt: PaymentAttempt;
  order: AdminOrderDetails | null;
  auditHistory: AuditEntry[];
}

interface GatewayValidationReport {
  attemptId: string;
  transactionId: string;
  gatewayStatus: string | null;
  validationId: string | null;
  bankTransactionId: string | null;
  riskLevel: RiskLevel;
  matches: boolean;
  mismatchReasons: string[];
  manualVerificationRecorded: boolean;
  canFulfill: boolean;
}

interface PaymentFulfillmentResult {
  status: 'fulfilled' | 'already_paid';
  orderNumber: string;
  transactionId: string;
  paidAt: string;
}

type BusyAction = 'revalidate' | 'manual' | 'fulfill' | null;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !payload || payload.success !== true || payload.data === undefined) {
    throw new Error(payload?.message || `Request failed with status ${response.status}.`);
  }

  return payload.data;
}

function formatCurrency(value: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

function formatDate(value: string | null): string {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Invalid date';
  }

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

function getStatusClasses(status: string): string {
  switch (status) {
    case 'review_required':
      return 'bg-amber-100 text-amber-800';

    case 'paid':
    case 'completed':
      return 'bg-emerald-100 text-emerald-800';

    case 'failed':
    case 'cancelled':
    case 'refunded':
      return 'bg-rose-100 text-rose-800';

    case 'expired':
      return 'bg-slate-200 text-slate-700';

    default:
      return 'bg-blue-100 text-blue-800';
  }
}

export default function AdminPaymentReviews() {
  const [queueData, setQueueData] = useState<PaymentReviewQueueData | null>(null);

  const [queueLoading, setQueueLoading] = useState(true);

  const [queueError, setQueueError] = useState<string | null>(null);

  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('review_required');

  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);

  const [details, setDetails] = useState<PaymentReviewDetailsData | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);

  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [validationReport, setValidationReport] = useState<GatewayValidationReport | null>(null);

  const [busyAction, setBusyAction] = useState<BusyAction>(null);

  const [verificationMethod, setVerificationMethod] =
    useState<VerificationMethod>('gateway_portal');

  const [verificationNote, setVerificationNote] = useState('');

  const [fulfillmentNote, setFulfillmentNote] = useState('');

  const [fulfillmentConfirmed, setFulfillmentConfirmed] = useState(false);

  const loadQueue = useCallback(async () => {
    setQueueLoading(true);
    setQueueError(null);

    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        status: statusFilter,
      });

      const data = await apiRequest<PaymentReviewQueueData>(
        `/api/admin/payments/reviews?${query.toString()}`,
      );

      setQueueData(data);
    } catch (error) {
      setQueueError(getErrorMessage(error));
    } finally {
      setQueueLoading(false);
    }
  }, [page, statusFilter]);

  const loadDetails = useCallback(async (attemptId: string) => {
    setDetailsLoading(true);
    setDetailsError(null);

    try {
      const data = await apiRequest<PaymentReviewDetailsData>(
        `/api/admin/payments/reviews/${encodeURIComponent(attemptId)}`,
      );

      setDetails(data);
    } catch (error) {
      setDetailsError(getErrorMessage(error));
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleSelectAttempt = (attemptId: string) => {
    setSelectedAttemptId(attemptId);

    setDetails(null);
    setValidationReport(null);

    setVerificationNote('');
    setFulfillmentNote('');
    setFulfillmentConfirmed(false);

    void loadDetails(attemptId);
  };

  const handleRevalidate = async () => {
    if (!selectedAttemptId) {
      return;
    }

    setBusyAction('revalidate');

    try {
      const report = await apiRequest<GatewayValidationReport>(
        `/api/admin/payments/reviews/${encodeURIComponent(selectedAttemptId)}/revalidate`,
        {
          method: 'POST',
        },
      );

      setValidationReport(report);

      if (report.matches) {
        toast.success('Gateway transaction matches the stored Payment records.');
      } else {
        toast.error('Gateway transaction has mismatches. Fulfillment is blocked.');
      }

      await Promise.all([loadDetails(selectedAttemptId), loadQueue()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const handleManualVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedAttemptId) {
      return;
    }

    if (verificationNote.trim().length < 20) {
      toast.error('Please provide at least 20 characters of verification notes.');
      return;
    }

    setBusyAction('manual');

    try {
      await apiRequest<{ audit: AuditEntry }>(
        `/api/admin/payments/reviews/${encodeURIComponent(selectedAttemptId)}/manual-verification`,
        {
          method: 'POST',
          body: JSON.stringify({
            verificationMethod,
            note: verificationNote.trim(),
          }),
        },
      );

      toast.success('Manual Verification recorded in the Audit History.');

      setVerificationNote('');
      setValidationReport(null);

      await loadDetails(selectedAttemptId);

      try {
        const report = await apiRequest<GatewayValidationReport>(
          `/api/admin/payments/reviews/${encodeURIComponent(selectedAttemptId)}/revalidate`,
          {
            method: 'POST',
          },
        );

        setValidationReport(report);

        if (report.riskLevel === 1 && !report.canFulfill) {
          toast.info(
            'Independent Merchant Portal or Merchant Support verification is still required.',
          );
        }
      } catch (revalidationError) {
        toast.warning(
          `Manual Verification was saved, but Gateway revalidation could not be refreshed: ${getErrorMessage(revalidationError)}`,
        );
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const handleFulfillment = async () => {
    if (!selectedAttemptId) {
      return;
    }

    if (!validationReport?.matches) {
      toast.error('Revalidate the Gateway transaction before Fulfillment.');
      return;
    }

    if (!fulfillmentConfirmed) {
      toast.error('Please confirm the Fulfillment action.');
      return;
    }

    if (fulfillmentNote.trim().length < 20) {
      toast.error('Please provide a Fulfillment note of at least 20 characters.');
      return;
    }

    setBusyAction('fulfill');

    try {
      const result = await apiRequest<{
        payment: PaymentFulfillmentResult;
      }>(`/api/admin/payments/reviews/${encodeURIComponent(selectedAttemptId)}/fulfill`, {
        method: 'POST',
        body: JSON.stringify({
          confirmation: true,
          note: fulfillmentNote.trim(),
        }),
      });

      if (result.payment.status === 'already_paid') {
        toast.success(
          'This Order was already paid using the same transaction. Records reconciled.',
        );
      } else {
        toast.success(`Payment verified. Order ${result.payment.orderNumber} has been Fulfilled.`);
      }

      setFulfillmentConfirmed(false);
      setFulfillmentNote('');
      setValidationReport(null);

      await Promise.all([loadDetails(selectedAttemptId), loadQueue()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const attempt = details?.attempt;
  const order = details?.order;

  const hasManualVerificationRecord =
    details?.auditHistory.some(
      entry => entry.action === 'manual_verification_recorded',
    ) ?? false;

  const independentManualVerificationRecorded =
    validationReport?.manualVerificationRecorded ??
    (details?.auditHistory.some(
      entry =>
        entry.action === 'manual_verification_recorded' &&
        /^Verification method: (gateway_portal|merchant_support)\./.test(
          entry.note ?? '',
        ),
    ) ?? false);

  const canFulfill =
    attempt?.status === 'review_required' &&
    validationReport?.matches === true &&
    validationReport.canFulfill === true;

  const pagination = queueData?.pagination;

  return (
    <section className="space-y-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-blue-700">Administration</p>

          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Payment Reviews</h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review exceptional payment transactions, verify Gateway records and maintain a complete
            administrative audit history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadQueue()}
          disabled={queueLoading}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {queueLoading ? 'Refreshing...' : 'Refresh Queue'}
        </button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Review Queue</h3>

                <p className="mt-1 text-sm text-slate-500">
                  {pagination?.totalItems ?? 0} matching Payment Attempts
                </p>
              </div>

              <label className="block">
                <span className="sr-only">Payment status filter</span>

                <select
                  value={statusFilter}
                  onChange={event => {
                    setStatusFilter(event.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:w-auto"
                >
                  <option value="review_required">Needs Review</option>

                  <option value="all">All Payment Attempts</option>
                </select>
              </label>
            </div>
          </div>

          <div className="min-h-80">
            {queueLoading ? (
              <div className="flex min-h-80 items-center justify-center px-5 text-sm text-slate-500">
                Loading Payment Review Queue...
              </div>
            ) : queueError ? (
              <div className="p-5">
                <p className="text-sm text-rose-700">{queueError}</p>

                <button
                  type="button"
                  onClick={() => void loadQueue()}
                  className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : !queueData?.items.length ? (
              <div className="flex min-h-80 flex-col items-center justify-center px-5 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-xl text-emerald-700">
                  ✓
                </div>

                <h4 className="mt-4 font-semibold text-slate-900">No Payment Reviews Found</h4>

                <p className="mt-1 max-w-xs text-sm leading-6 text-slate-500">
                  There are currently no Payment Attempts matching this filter.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {queueData.items.map(item => {
                  const selected = selectedAttemptId === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectAttempt(item.id)}
                      className={`block w-full p-5 text-left transition ${
                        selected
                          ? 'bg-blue-50 ring-1 ring-inset ring-blue-200'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {item.orderNumber}
                          </p>

                          <p className="mt-1 break-all text-xs text-slate-500">
                            {item.transactionId}
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(item.status)}`}
                        >
                          {formatLabel(item.status)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">Buyer</p>

                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {item.order?.buyerName ?? 'Order unavailable'}
                          </p>

                          <p className="text-xs text-slate-500">{item.order?.buyerEmail ?? ''}</p>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-slate-500">Payment Amount</p>

                          <p className="mt-1 font-bold tabular-nums text-slate-900">
                            {formatCurrency(item.amount, item.currency)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          Risk:{' '}
                          {item.riskLevel === null
                            ? 'Unknown'
                            : item.riskLevel === 1
                              ? 'High'
                              : 'Low'}
                        </span>

                        <span>{formatDate(item.createdAt)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 p-4">
            <p className="text-xs text-slate-500">
              Page {pagination && pagination.totalItems > 0 ? pagination.page : 0} of {pagination?.totalPages ?? 0}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!pagination?.hasPreviousPage || queueLoading}
                onClick={() => setPage(current => Math.max(1, current - 1))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={!pagination?.hasNextPage || queueLoading}
                onClick={() => setPage(current => current + 1)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <section className="min-w-0 space-y-6">
          {!selectedAttemptId ? (
            <div className="flex min-h-96 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <h3 className="font-semibold text-slate-900">Select a Payment Attempt</h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                Choose an item from the Review Queue to inspect its Order, Gateway details and
                administrative Audit History.
              </p>
            </div>
          ) : detailsLoading ? (
            <div className="flex min-h-96 items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              Loading Payment Attempt Details...
            </div>
          ) : detailsError ? (
            <div className="rounded-2xl border border-rose-200 bg-white p-6">
              <p className="text-sm text-rose-700">{detailsError}</p>

              <button
                type="button"
                onClick={() => void loadDetails(selectedAttemptId)}
                className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
              >
                Try again
              </button>
            </div>
          ) : details && attempt ? (
            <>
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                      Payment Attempt
                    </p>

                    <h3 className="mt-1 break-all text-lg font-bold text-slate-900">
                      {attempt.transactionId}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">Order {attempt.orderNumber}</p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusClasses(attempt.status)}`}
                  >
                    {formatLabel(attempt.status)}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Attempt Amount</p>

                    <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
                      {formatCurrency(attempt.amount, attempt.currency)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-slate-500">Risk Level</p>

                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {attempt.riskLevel === null
                        ? 'Unknown'
                        : attempt.riskLevel === 1
                          ? 'High'
                          : 'Low'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">SSLCOMMERZ Validation ID</p>

                    <p className="mt-1 break-all text-sm text-slate-800">
                      {attempt.validationId ?? 'Not available'}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Bank Transaction ID</p>

                    <p className="mt-1 break-all text-sm text-slate-800">
                      {attempt.bankTransactionId ?? 'Not available'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Gateway Status</p>

                    <p className="mt-1 text-sm text-slate-800">
                      {attempt.gatewayStatus ?? 'Not available'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Created At</p>

                    <p className="mt-1 text-sm text-slate-800">{formatDate(attempt.createdAt)}</p>
                  </div>
                </div>

                {attempt.failureReason && (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-xs font-semibold text-amber-900">Review Reason</p>

                    <p className="mt-1 break-words text-sm leading-6 text-amber-800">
                      {attempt.failureReason}
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900">Order Information</h3>

                {!order ? (
                  <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                    The Order associated with this Payment Attempt could not be found. Fulfillment
                    must remain blocked until this is investigated.
                  </p>
                ) : (
                  <>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-slate-500">Buyer Name</p>

                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {order.buyer.name}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Buyer Email</p>

                        <p className="mt-1 break-all text-sm text-slate-800">{order.buyer.email}</p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Order Status</p>

                        <span
                          className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(order.orderStatus)}`}
                        >
                          {formatLabel(order.orderStatus)}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Payment Status</p>

                        <span
                          className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(order.paymentStatus)}`}
                        >
                          {formatLabel(order.paymentStatus)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <h4 className="text-sm font-semibold text-slate-800">Purchased Products</h4>

                      <div className="mt-3 divide-y divide-slate-100">
                        {order.items.map(item => (
                          <div
                            key={item.productId}
                            className="flex items-start justify-between gap-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-sm font-medium text-slate-900">
                                {item.productName}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                {item.category} · Seller: {item.sellerName}
                              </p>

                              <p className="mt-1 text-xs text-slate-500">
                                Quantity: {item.quantity}
                              </p>
                            </div>

                            <p className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                              {formatCurrency(item.lineTotal, order.currency)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
                      <span className="text-sm font-semibold text-slate-700">Order Total</span>

                      <span className="text-xl font-bold tabular-nums text-slate-900">
                        {formatCurrency(order.total, order.currency)}
                      </span>
                    </div>
                  </>
                )}
              </section>

              {attempt.status === 'review_required' && (
                <>
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Gateway Revalidation</h3>

                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        Fetch the authoritative transaction status from SSLCOMMERZ and compare it
                        with the stored Payment, Order and Buyer references.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRevalidate()}
                      disabled={busyAction !== null || !attempt.validationId}
                      className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {busyAction === 'revalidate'
                        ? 'Revalidating...'
                        : 'Revalidate with SSLCOMMERZ'}
                    </button>

                    {!attempt.validationId && (
                      <p className="mt-3 text-sm text-rose-700">
                        A Gateway Validation ID is required before revalidation.
                      </p>
                    )}

                    {validationReport && (
                      <div
                        className={`mt-5 rounded-xl border p-4 ${
                          validationReport.matches
                            ? 'border-emerald-200 bg-emerald-50'
                            : 'border-rose-200 bg-rose-50'
                        }`}
                      >
                        <p
                          className={`text-sm font-bold ${
                            validationReport.matches ? 'text-emerald-900' : 'text-rose-900'
                          }`}
                        >
                          {validationReport.matches
                            ? 'Gateway References Match'
                            : 'Gateway Verification Mismatch'}
                        </p>

                        <p className="mt-1 text-xs text-slate-600">
                          Status: {validationReport.gatewayStatus ?? 'Unknown'}
                          {' · '}
                          Risk:{' '}
                          {validationReport.riskLevel === null
                            ? 'Unknown'
                            : validationReport.riskLevel === 1
                              ? 'High'
                              : 'Low'}
                        </p>

                        {validationReport.mismatchReasons.length > 0 && (
                          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-rose-800">
                            {validationReport.mismatchReasons.map((reason, index) => (
                              <li key={`${index}-${reason}`}>{reason}</li>
                            ))}
                          </ul>
                        )}

                        {validationReport.riskLevel === 1 &&
                          !independentManualVerificationRecorded && (
                            <p className="mt-3 text-sm font-medium text-amber-900">
                              High-risk Payment: independent verification through the SSLCOMMERZ
                              Merchant Portal or Merchant Support is required before Fulfillment.
                            </p>
                          )}

                        {validationReport.matches && (
                          <p className="mt-3 text-sm font-medium text-emerald-800">
                            {canFulfill
                              ? 'The Payment meets the current verification requirements. Fulfillment will revalidate it again on the server.'
                              : 'The transaction matches, but any additional risk-review requirements must be completed before Fulfillment.'}
                          </p>
                        )}
                      </div>
                    )}
                  </section>

                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900">Manual Verification</h3>

                    <p className="mt-1 text-sm leading-6 text-slate-500">
                      Record the method and findings of an independent administrative verification.
                      This action does not mark the Order as paid.
                    </p>

                    {hasManualVerificationRecord && (
                      <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
                        A Manual Verification record already exists in the Audit History.
                      </p>
                    )}

                    <form onSubmit={handleManualVerification} className="mt-4 space-y-4">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-slate-700">
                          Verification Method
                        </span>

                        <select
                          value={verificationMethod}
                          onChange={event =>
                            setVerificationMethod(event.target.value as VerificationMethod)
                          }
                          disabled={busyAction !== null}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        >
                          <option value="gateway_portal">SSLCOMMERZ Merchant Portal</option>

                          <option value="merchant_support">SSLCOMMERZ Merchant Support</option>

                          <option value="buyer_confirmation">Buyer Confirmation</option>

                          <option value="other">Other Verification Method</option>
                        </select>
                      </label>

                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-slate-700">
                          Verification Findings
                        </span>

                        <textarea
                          value={verificationNote}
                          onChange={event => setVerificationNote(event.target.value)}
                          minLength={20}
                          maxLength={1000}
                          rows={4}
                          placeholder="Explain what was independently checked and what evidence was reviewed..."
                          disabled={busyAction !== null}
                          className="w-full resize-y rounded-xl border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                        />

                        <span className="mt-1 block text-right text-xs text-slate-400">
                          {verificationNote.length}/1000 characters
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={busyAction !== null || verificationNote.trim().length < 20}
                        className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {busyAction === 'manual'
                          ? 'Saving Verification...'
                          : 'Record Manual Verification'}
                      </button>
                    </form>
                  </section>

                  <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <h3 className="text-lg font-bold text-amber-950">Order Fulfillment</h3>

                    <p className="mt-2 text-sm leading-6 text-amber-900">
                      Fulfillment marks the Order as paid and removes only the purchased Products
                      from the Buyer&apos;s Cart. The server performs Gateway Validation again
                      before applying those changes.
                    </p>

                    <label className="mt-5 block">
                      <span className="mb-1.5 block text-sm font-semibold text-amber-950">
                        Administrative Fulfillment Reason
                      </span>

                      <textarea
                        value={fulfillmentNote}
                        onChange={event => setFulfillmentNote(event.target.value)}
                        minLength={20}
                        maxLength={1000}
                        rows={3}
                        disabled={busyAction !== null}
                        placeholder="Explain why this verified Payment is approved for Order Fulfillment..."
                        className="w-full resize-y rounded-xl border border-amber-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-slate-100"
                      />

                      <span className="mt-1 block text-right text-xs text-amber-800">
                        {fulfillmentNote.length}/1000 characters
                      </span>
                    </label>

                    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-300 bg-white p-4">
                      <input
                        type="checkbox"
                        checked={fulfillmentConfirmed}
                        onChange={event => setFulfillmentConfirmed(event.target.checked)}
                        disabled={busyAction !== null}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
                      />

                      <span className="text-sm leading-6 text-slate-700">
                        I confirm that this transaction has been reviewed and I authorize marking
                        the associated Order as paid.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleFulfillment()}
                      disabled={
                        busyAction !== null ||
                        !canFulfill ||
                        !fulfillmentConfirmed ||
                        fulfillmentNote.trim().length < 20
                      }
                      className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === 'fulfill'
                        ? 'Verifying and Fulfilling...'
                        : 'Verify Again & Fulfill Order'}
                    </button>

                    {!validationReport && (
                      <p className="mt-3 text-xs leading-5 text-amber-900">
                        Gateway Revalidation is required before this action can be enabled.
                      </p>
                    )}

                    {validationReport && !canFulfill && validationReport.matches && (
                      <p className="mt-3 text-xs leading-5 text-amber-900">
                        Complete the required Manual Verification or resolve the Payment&apos;s
                        current review restrictions before Fulfillment.
                      </p>
                    )}
                  </section>
                </>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Administrative Audit History
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Recorded review and verification actions.
                    </p>
                  </div>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                    {details.auditHistory.length} records
                  </span>
                </div>

                {!details.auditHistory.length ? (
                  <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                    No administrative audit records are available yet.
                  </p>
                ) : (
                  <div className="mt-5 space-y-4">
                    {details.auditHistory.map(entry => (
                      <article key={entry.id} className="border-l-2 border-blue-200 pl-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">
                            {formatLabel(entry.action)}
                          </h4>

                          <time className="text-xs text-slate-500">
                            {formatDate(entry.createdAt)}
                          </time>
                        </div>

                        {entry.note && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                            {entry.note}
                          </p>
                        )}

                        <p className="mt-2 break-all text-xs text-slate-400">
                          Admin ID: {entry.adminId}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              No Payment Attempt details are available.
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

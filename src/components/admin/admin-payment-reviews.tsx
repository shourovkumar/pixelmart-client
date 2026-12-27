'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';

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
  | 'review_required'
  | 'refunded';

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

interface GatewayQueryRecordData {
  found: boolean;
  ambiguous: boolean;
  queryMethod: string;
  matchingRecordCount: number;
  status: string | null;
  transactionId: string | null;
  validationId: string | null;
  bankTransactionId: string | null;
  currency: string | null;
  amount: number | null;
  riskLevel: RiskLevel;
  transactionDate: string | null;
  identityMatches: boolean;
  amountMatches: boolean;
  currencyMatches: boolean;
  referencesMatch: boolean;
  matches: boolean;
  mismatchReasons: string[];
}

interface GatewayTransactionQueryData {
  attempt: {
    id: string;
    orderId: string;
    orderNumber: string;
    transactionId: string;
    status: PaymentReviewStatus;
    amount: number;
    currency: string;
    sessionKeyAvailable: boolean;
    createdAt: string;
    expiresAt: string;
  };
  order: {
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    total: number;
    currency: string;
  } | null;
  gateway: GatewayQueryRecordData;
  recommendedNextStep:
    | 'gateway_transaction_not_found'
    | 'manual_reconciliation_required'
    | 'gateway_validation_required'
    | 'wait_for_gateway'
    | 'gateway_reports_failure';
  readOnly: boolean;
  message: string;
}

interface GatewayHoldActionResult {
  attemptId: string;
  orderId: string;
  orderNumber: string;
  orderStatus: 'expired';
  paymentStatus: 'expired' | 'review_required';
  gatewayStatus: 'PENDING' | 'FAILED';
  auditId: string;
}

interface PaymentFulfillmentResult {
  status: 'fulfilled' | 'already_paid';
  orderNumber: string;
  transactionId: string;
  paidAt: string;
}

interface CallbackRecoveryResult {
  attemptId: string;
  orderId: string;
  orderNumber: string;
  transactionId: string;
  orderStatus: 'pending_payment' | 'expired';
  paymentStatus: 'review_required';
  attemptStatus: 'review_required';
  gatewayStatus: 'VALID' | 'VALIDATED';
  validationId: string;
  bankTransactionId: string;
  riskLevel: 0 | 1;
  auditId: string;
}

type PaymentRefundStatus =
  | 'initiating'
  | 'processing'
  | 'refunded'
  | 'failed'
  | 'needs_review';

interface PaymentRefundItem {
  id: string;
  refundTransactionId: string;
  refundReferenceId: string | null;
  amount: number;
  currency: string;
  reason: string;
  status: PaymentRefundStatus;
  gatewayStatus: string | null;
  errorReason: string | null;
  createdAt: string;
  updatedAt: string;
  initiatedAt: string | null;
  completedAt: string | null;
}

interface PaymentRefundHistoryData {
  items: PaymentRefundItem[];
  currency: string;
  originalAmount: number;
  totalRefunded: number;
  reservedAmount: number;
  remainingRefundable: number;
}

interface PaymentRefundStatusCheckData {
  refund: PaymentRefundItem;
  totalRefunded: number;
  remainingRefundable: number;
  fullyRefunded: boolean;
}

type BusyAction =
  | 'callback-recovery'
  | 'gateway-query'
  | 'gateway-hold'
  | 'gateway-release'
  | 'revalidate'
  | 'manual'
  | 'fulfill'
  | 'refund-initiate'
  | 'refund-status'
  | null;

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
    case 'needs_review':
    case 'initiating':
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

  const selectedAttemptIdRef = useRef<string | null>(null);

  const [details, setDetails] = useState<PaymentReviewDetailsData | null>(null);

  const [detailsLoading, setDetailsLoading] = useState(false);

  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [validationReport, setValidationReport] = useState<GatewayValidationReport | null>(null);

  const [gatewayQueryResult, setGatewayQueryResult] =
    useState<GatewayTransactionQueryData | null>(null);

  const [gatewayQueryError, setGatewayQueryError] = useState<string | null>(null);

  const [recoveryValidationId, setRecoveryValidationId] = useState('');
  const [recoveryNote, setRecoveryNote] = useState('');
  const [recoveryConfirmed, setRecoveryConfirmed] = useState(false);

  const [gatewayHoldNote, setGatewayHoldNote] = useState('');
  const [gatewayHoldConfirmed, setGatewayHoldConfirmed] = useState(false);

  const [gatewayReleaseNote, setGatewayReleaseNote] = useState('');
  const [gatewayReleaseConfirmed, setGatewayReleaseConfirmed] = useState(false);

  const [busyAction, setBusyAction] = useState<BusyAction>(null);

  const [verificationMethod, setVerificationMethod] =
    useState<VerificationMethod>('gateway_portal');

  const [verificationNote, setVerificationNote] = useState('');

  const [fulfillmentNote, setFulfillmentNote] = useState('');

  const [fulfillmentConfirmed, setFulfillmentConfirmed] = useState(false);

  const [refundHistory, setRefundHistory] =
    useState<PaymentRefundHistoryData | null>(null);
  const [refundHistoryLoading, setRefundHistoryLoading] = useState(false);
  const [refundHistoryError, setRefundHistoryError] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundConfirmed, setRefundConfirmed] = useState(false);
  const refundIdempotencyKeyRef = useRef<string | null>(null);
  const refundRequestFingerprintRef = useRef<string | null>(null);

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

      if (selectedAttemptIdRef.current === attemptId) {
        setDetails(data);
      }
    } catch (error) {
      if (selectedAttemptIdRef.current === attemptId) {
        setDetailsError(getErrorMessage(error));
      }
    } finally {
      if (selectedAttemptIdRef.current === attemptId) {
        setDetailsLoading(false);
      }
    }
  }, []);

  const loadRefundHistory = useCallback(async (attemptId: string) => {
    setRefundHistoryLoading(true);
    setRefundHistoryError(null);

    try {
      const data = await apiRequest<PaymentRefundHistoryData>(
        `/api/admin/payments/reviews/${encodeURIComponent(attemptId)}/refunds`,
      );

      if (selectedAttemptIdRef.current === attemptId) {
        setRefundHistory(data);
      }
    } catch (error) {
      if (selectedAttemptIdRef.current === attemptId) {
        setRefundHistoryError(getErrorMessage(error));
      }
    } finally {
      if (selectedAttemptIdRef.current === attemptId) {
        setRefundHistoryLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const handleSelectAttempt = (attemptId: string) => {
    selectedAttemptIdRef.current = attemptId;
    setSelectedAttemptId(attemptId);

    setDetails(null);
    setValidationReport(null);
    setGatewayQueryResult(null);
    setGatewayQueryError(null);

    setRecoveryValidationId('');
    setRecoveryNote('');
    setRecoveryConfirmed(false);

    setGatewayHoldNote('');
    setGatewayHoldConfirmed(false);
    setGatewayReleaseNote('');
    setGatewayReleaseConfirmed(false);

    setVerificationNote('');
    setFulfillmentNote('');
    setFulfillmentConfirmed(false);

    setRefundHistory(null);
    setRefundHistoryError(null);
    setRefundAmount('');
    setRefundReason('');
    setRefundConfirmed(false);
    refundIdempotencyKeyRef.current = null;
    refundRequestFingerprintRef.current = null;

    void loadDetails(attemptId);
    void loadRefundHistory(attemptId);
  };

  const handleGatewayQuery = async () => {
    const attemptId = selectedAttemptId;
    const selectedDetails = details;

    if (
      !attemptId ||
      !selectedDetails ||
      selectedDetails.attempt.id !== attemptId ||
      selectedDetails.attempt.status !== 'expired'
    ) {
      return;
    }

    setBusyAction('gateway-query');
    setGatewayQueryResult(null);
    setGatewayQueryError(null);

    try {
      const result = await apiRequest<GatewayTransactionQueryData>(
        '/api/admin/payments/reviews/' +
          encodeURIComponent(attemptId) +
          '/gateway-status',
      );

      // Ignore a response if the Admin selected another Attempt
      // while this Gateway request was still running.
      if (selectedAttemptIdRef.current !== attemptId) {
        return;
      }

      // Never display a response for a different Attempt or
      // a response that does not explicitly confirm read-only mode.
      if (result.attempt.id !== attemptId || result.readOnly !== true) {
        throw new Error(
          'Gateway Query response could not be safely verified. The result was withheld.',
        );
      }

      setGatewayQueryResult(result);

      if (!result.gateway.found) {
        toast.info(
          'No matching Gateway transaction was found. This does not mean the Payment failed.',
        );
      } else if (result.gateway.ambiguous) {
        toast.warning(
          'Multiple Gateway records were found. Manual reconciliation is required.',
        );
      } else if (result.gateway.matches) {
        toast.success(
          'Gateway transaction metadata matches the stored references. Payment status is unchanged.',
        );
      } else {
        toast.warning(
          'A Gateway transaction was found, but some stored references do not match.',
        );
      }
    } catch (error) {
      const message = getErrorMessage(error);

      if (selectedAttemptIdRef.current === attemptId) {
        setGatewayQueryError(message);
        toast.error(message);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCallbackRecovery = async () => {
    const attemptId = selectedAttemptId;
    const selectedDetails = details;

    if (
      !attemptId ||
      !selectedDetails ||
      selectedDetails.attempt.id !== attemptId ||
      !selectedDetails.order
    ) {
      toast.error('Select a valid Payment Attempt and Order first.');
      return;
    }

    const selectedAttempt = selectedDetails.attempt;
    const selectedOrder = selectedDetails.order;

    const stateMatches =
      (selectedAttempt.status === 'pending' &&
        selectedOrder.orderStatus === 'pending_payment' &&
        selectedOrder.paymentStatus === 'pending') ||
      (selectedAttempt.status === 'expired' &&
        selectedOrder.orderStatus === 'expired' &&
        selectedOrder.paymentStatus === 'expired');

    if (
      selectedAttempt.provider !== 'sslcommerz' ||
      !stateMatches ||
      selectedAttempt.validationId
    ) {
      toast.error(
        'Recovery is only available for a matching Pending or Expired SSLCOMMERZ Attempt without an existing Validation ID.',
      );
      return;
    }

    const validationId = recoveryValidationId.trim();
    const note = recoveryNote.trim();

    if (!validationId || validationId.length > 200) {
      toast.error('Enter a valid SSLCOMMERZ Validation ID.');
      return;
    }

    if (note.length < 20 || note.length > 1000) {
      toast.error('The Recovery note must contain 20 to 1000 characters.');
      return;
    }

    if (!recoveryConfirmed) {
      toast.error('Explicit Admin confirmation is required.');
      return;
    }

    setBusyAction('callback-recovery');

    try {
      const result = await apiRequest<CallbackRecoveryResult>(
        '/api/admin/payments/reviews/' +
          encodeURIComponent(attemptId) +
          '/recover-callback',
        {
          method: 'POST',
          body: JSON.stringify({
            confirmation: true,
            validationId,
            note,
          }),
        },
      );

      if (
        result.attemptId !== attemptId ||
        result.transactionId !== selectedAttempt.transactionId ||
        result.attemptStatus !== 'review_required' ||
        result.paymentStatus !== 'review_required' ||
        result.validationId !== validationId
      ) {
        throw new Error(
          'The Recovery response did not match the selected Payment Attempt. Refresh and investigate.',
        );
      }

      if (selectedAttemptIdRef.current === attemptId) {
        setRecoveryValidationId('');
        setRecoveryNote('');
        setRecoveryConfirmed(false);
        setValidationReport(null);

        toast.success(
          'SSLCOMMERZ Validation succeeded. The Order moved to Review Required; it has NOT been marked as paid.',
        );
      }

      await Promise.all([
        loadDetails(attemptId),
        loadQueue(),
      ]);
    } catch (error) {
      if (selectedAttemptIdRef.current === attemptId) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleGatewayHold = async () => {
    const attemptId = selectedAttemptId;
    const currentDetails = details;
    const query = gatewayQueryResult;

    if (
      !attemptId ||
      !currentDetails ||
      currentDetails.attempt.id !== attemptId ||
      currentDetails.attempt.status !== 'expired' ||
      currentDetails.order?.orderStatus !== 'expired' ||
      currentDetails.order.paymentStatus !== 'expired' ||
      query?.attempt.id !== attemptId ||
      !query.gateway.found ||
      query.gateway.ambiguous ||
      query.gateway.status !== 'PENDING' ||
      !query.gateway.matches
    ) {
      toast.error('A matching PENDING Gateway transaction is required before Hold.');
      return;
    }

    if (!gatewayHoldConfirmed) {
      toast.error('Please confirm the Payment Hold.');
      return;
    }

    if (gatewayHoldNote.trim().length < 20) {
      toast.error('Please provide a Hold reason of at least 20 characters.');
      return;
    }

    setBusyAction('gateway-hold');

    try {
      const result = await apiRequest<GatewayHoldActionResult>(
        '/api/admin/payments/reviews/' +
          encodeURIComponent(attemptId) +
          '/gateway-hold',
        {
          method: 'POST',
          body: JSON.stringify({
            confirmation: true,
            note: gatewayHoldNote.trim(),
          }),
        },
      );

      toast.success(
        'Payment Hold applied to Order ' + result.orderNumber +
        '. Buyer Checkout is now temporarily blocked.',
      );

      setGatewayHoldNote('');
      setGatewayHoldConfirmed(false);
      setGatewayQueryResult(null);

      await Promise.all([loadDetails(attemptId), loadQueue()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const handleGatewayRelease = async () => {
    const attemptId = selectedAttemptId;
    const currentDetails = details;
    const query = gatewayQueryResult;

    if (
      !attemptId ||
      !currentDetails ||
      currentDetails.attempt.id !== attemptId ||
      currentDetails.attempt.status !== 'expired' ||
      currentDetails.order?.orderStatus !== 'expired' ||
      currentDetails.order.paymentStatus !== 'review_required' ||
      query?.attempt.id !== attemptId ||
      !query.gateway.found ||
      query.gateway.ambiguous ||
      query.gateway.status !== 'FAILED' ||
      !query.gateway.matches
    ) {
      toast.error('A matching FAILED Gateway transaction is required before Release.');
      return;
    }

    if (!gatewayReleaseConfirmed) {
      toast.error('Please confirm the Payment Hold release.');
      return;
    }

    if (gatewayReleaseNote.trim().length < 20) {
      toast.error('Please provide a Release reason of at least 20 characters.');
      return;
    }

    setBusyAction('gateway-release');

    try {
      const result = await apiRequest<GatewayHoldActionResult>(
        '/api/admin/payments/reviews/' +
          encodeURIComponent(attemptId) +
          '/gateway-hold/release',
        {
          method: 'POST',
          body: JSON.stringify({
            confirmation: true,
            note: gatewayReleaseNote.trim(),
          }),
        },
      );

      toast.success(
        'Gateway confirmed FAILED. Payment Hold released for Order ' +
          result.orderNumber +
          '.',
      );

      setGatewayReleaseNote('');
      setGatewayReleaseConfirmed(false);
      setGatewayQueryResult(null);

      await Promise.all([loadDetails(attemptId), loadQueue()]);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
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

  const handleInitiateRefund = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const attemptId = selectedAttemptId;
    const selectedDetails = details;
    const selectedAttempt = selectedDetails?.attempt;
    const amount = Number(refundAmount);
    const reason = refundReason.trim();

    if (
      !attemptId ||
      !selectedAttempt ||
      selectedDetails?.attempt.id !== attemptId ||
      selectedAttempt.status !== 'paid' ||
      selectedDetails.order?.paymentStatus !== 'paid'
    ) {
      toast.error('Only a currently paid Order and Payment Attempt can be refunded.');
      return;
    }

    if (!selectedAttempt.validationId || !selectedAttempt.bankTransactionId) {
      toast.error('A verified Gateway Validation ID and Bank Transaction ID are required.');
      return;
    }

    if (!refundHistory || refundHistory.remainingRefundable <= 0) {
      toast.error('No refundable balance is currently available. Refresh Refund History.');
      return;
    }

    const amountCents = Math.round(amount * 100);
    const remainingCents = Math.round(refundHistory.remainingRefundable * 100);

    if (
      !Number.isFinite(amount) ||
      amountCents <= 0 ||
      Math.abs(amount * 100 - amountCents) > 1e-7 ||
      amountCents > remainingCents
    ) {
      toast.error('Enter a valid amount (maximum two decimal places) within the remaining refundable balance.');
      return;
    }

    if (reason.length < 20 || reason.length > 255) {
      toast.error('The Refund reason must contain between 20 and 255 characters.');
      return;
    }

    if (!refundConfirmed) {
      toast.error('Explicit Admin confirmation is required before initiating a Refund.');
      return;
    }

    const requestFingerprint = JSON.stringify([amountCents, reason]);
    let idempotencyKey = refundIdempotencyKeyRef.current;

    if (
      idempotencyKey &&
      refundRequestFingerprintRef.current !== requestFingerprint
    ) {
      toast.error('A previous Refund request has an uncertain outcome. Restore the original amount and reason, or refresh Refund History and reconcile that request before starting another.');
      return;
    }

    if (!idempotencyKey) {
      if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
        toast.error('This browser cannot create a secure Refund request key. Please use an updated browser.');
        return;
      }

      idempotencyKey = crypto.randomUUID();
      refundIdempotencyKeyRef.current = idempotencyKey;
      refundRequestFingerprintRef.current = requestFingerprint;
    }

    setBusyAction('refund-initiate');

    try {
      const refund = await apiRequest<PaymentRefundItem>(
        `/api/admin/payments/reviews/${encodeURIComponent(attemptId)}/refunds`,
        {
          method: 'POST',
          body: JSON.stringify({
            confirmation: true,
            idempotencyKey,
            amount: amountCents / 100,
            reason,
          }),
        },
      );

      // The server has acknowledged this idempotent request. A later, distinct
      // Refund must receive a fresh key; network failures retain the old key.
      if (refundIdempotencyKeyRef.current === idempotencyKey) {
        refundIdempotencyKeyRef.current = null;
        refundRequestFingerprintRef.current = null;
      }

      if (selectedAttemptIdRef.current !== attemptId) {
        return;
      }

      if (refund.status === 'processing') {
        toast.info('Refund request was initiated. Check Gateway Status for final confirmation.');
      } else if (refund.status === 'failed') {
        toast.error('SSLCOMMERZ rejected the Refund request. Review the returned details.');
      } else {
        toast.warning('Refund outcome requires reconciliation. The amount remains counted against the refundable balance.');
      }

      setRefundAmount('');
      setRefundReason('');
      setRefundConfirmed(false);

      await Promise.all([
        loadRefundHistory(attemptId),
        loadDetails(attemptId),
        loadQueue(),
      ]);
    } catch (error) {
      // Keep the same idempotency key after an ambiguous network failure so
      // retrying cannot accidentally create a second Gateway Refund request.
      if (selectedAttemptIdRef.current === attemptId) {
        toast.error(getErrorMessage(error));
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCheckRefundStatus = async (refund: PaymentRefundItem) => {
    const attemptId = selectedAttemptId;

    if (!attemptId || !refund.id || !refund.refundReferenceId) {
      toast.error('A Gateway Refund Reference ID is required for a status query.');
      return;
    }

    setBusyAction('refund-status');

    try {
      const result = await apiRequest<PaymentRefundStatusCheckData>(
        `/api/admin/payments/reviews/${encodeURIComponent(attemptId)}/refunds/${encodeURIComponent(refund.id)}/status`,
        { method: 'POST' },
      );

      if (selectedAttemptIdRef.current !== attemptId) {
        return;
      }

      if (result.fullyRefunded) {
        toast.success('SSLCOMMERZ confirmed the full Refund. The Order is now Refunded.');
      } else if (result.refund.status === 'refunded') {
        toast.success('SSLCOMMERZ confirmed this Refund. A remaining balance may still be refundable.');
      } else if (result.refund.status === 'processing') {
        toast.info('SSLCOMMERZ still reports the Refund as processing.');
      } else {
        toast.warning('The Refund needs further reconciliation. Its amount remains counted against the refundable balance.');
      }

      await Promise.all([
        loadRefundHistory(attemptId),
        loadDetails(attemptId),
        loadQueue(),
      ]);
    } catch (error) {
      if (selectedAttemptIdRef.current === attemptId) {
        toast.error(getErrorMessage(error));
      }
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

              {(attempt.status === 'pending' || attempt.status === 'expired') &&
                !attempt.validationId &&
                order &&
                ((attempt.status === 'pending' &&
                  order.orderStatus === 'pending_payment' &&
                  order.paymentStatus === 'pending') ||
                  (attempt.status === 'expired' &&
                    order.orderStatus === 'expired' &&
                    order.paymentStatus === 'expired')) && (
                  <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900">
                      Recover Missing Gateway Callback
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      Use the Validation ID from the SSLCOMMERZ Merchant Portal when the
                      customer completed payment but the browser Callback or IPN did not
                      reach PixelMart.
                    </p>

                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                      The server will contact SSLCOMMERZ directly and compare the transaction
                      ID, amount, currency, Order, Attempt, Buyer and risk level. A successful
                      Recovery moves the Order to Review Required only. It does NOT mark the
                      Order as paid or grant downloads.
                    </p>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                        SSLCOMMERZ Validation ID
                      </span>

                      <input
                        type="text"
                        value={recoveryValidationId}
                        onChange={event => setRecoveryValidationId(event.target.value)}
                        maxLength={200}
                        autoComplete="off"
                        spellCheck={false}
                        disabled={busyAction !== null}
                        placeholder="Paste the val_id from the Merchant Portal"
                        className="w-full rounded-xl border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                      />
                    </label>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Administrative Recovery Note
                      </span>

                      <textarea
                        value={recoveryNote}
                        onChange={event => setRecoveryNote(event.target.value)}
                        minLength={20}
                        maxLength={1000}
                        rows={4}
                        disabled={busyAction !== null}
                        placeholder="Explain that the temporary Cloudflare Callback URL failed and the Merchant Portal shows a successful transaction..."
                        className="w-full resize-y rounded-xl border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                      />

                      <span className="mt-1 block text-right text-xs text-slate-400">
                        {recoveryNote.length}/1000 characters (minimum 20)
                      </span>
                    </label>

                    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-slate-50 p-4">
                      <input
                        type="checkbox"
                        checked={recoveryConfirmed}
                        onChange={event => setRecoveryConfirmed(event.target.checked)}
                        disabled={busyAction !== null}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
                      />

                      <span className="text-sm leading-6 text-slate-700">
                        I confirm that I checked the SSLCOMMERZ Merchant Portal and authorize
                        the server to validate this transaction and move it into administrative
                        review. I understand this action does not mark the Order as paid.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleCallbackRecovery()}
                      disabled={
                        busyAction !== null ||
                        !recoveryConfirmed ||
                        !recoveryValidationId.trim() ||
                        recoveryNote.trim().length < 20
                      }
                      className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === 'callback-recovery'
                        ? 'Validating with SSLCOMMERZ...'
                        : 'Validate & Recover Callback'}
                    </button>
                  </section>
                )}

              {attempt.status === 'expired' && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      Read-only Gateway Transaction Query
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Query SSLCOMMERZ using the stored Gateway Session ID or Transaction ID.
                      The returned metadata will be compared with the local Payment and Order
                      references.
                    </p>

                    <p className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm leading-6 text-blue-900">
                      This is a read-only operation. It does not mark the Payment as paid or
                      failed, change the Order, modify the Cart, or create an Audit record.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleGatewayQuery()}
                    disabled={busyAction !== null}
                    className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                  >
                    {busyAction === 'gateway-query'
                      ? 'Querying SSLCOMMERZ...'
                      : 'Query Gateway Status'}
                  </button>

                  {gatewayQueryError && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
                      <p className="text-sm font-semibold text-rose-900">
                        Gateway Query Failed
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-rose-800">
                        {gatewayQueryError}
                      </p>
                    </div>
                  )}

                  {gatewayQueryResult?.attempt.id === attempt.id && (
                    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      {(() => {
                        const gateway = gatewayQueryResult.gateway;

                        return (
                          <>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-bold text-slate-900">
                                  Gateway Query Result
                                </h4>

                                <p className="mt-1 text-xs text-slate-500">
                                  Query method: {formatLabel(gateway.queryMethod)}
                                </p>
                              </div>

                              <span
                                className={
                                  'rounded-full px-3 py-1 text-xs font-semibold ' +
                                  (gateway.ambiguous || !gateway.found
                                    ? 'bg-amber-100 text-amber-900'
                                    : 'bg-emerald-100 text-emerald-900')
                                }
                              >
                                {gateway.ambiguous
                                  ? 'Ambiguous Records'
                                  : gateway.found
                                    ? 'Record Found'
                                    : 'Not Found'}
                              </span>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Gateway Status</p>

                                <p className="mt-1 break-all font-semibold text-slate-900">
                                  {gateway.status
                                    ? formatLabel(gateway.status)
                                    : 'Not returned'}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Metadata Comparison</p>

                                <p className="mt-1 font-semibold text-slate-900">
                                  {gateway.matches
                                    ? 'References Match'
                                    : 'Mismatch / Incomplete'}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Gateway Amount</p>

                                <p className="mt-1 font-semibold tabular-nums text-slate-900">
                                  {gateway.amount === null
                                    ? 'Not returned'
                                    : formatCurrency(
                                        gateway.amount,
                                        gateway.currency ?? attempt.currency,
                                      )}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Gateway Currency</p>

                                <p className="mt-1 font-semibold text-slate-900">
                                  {gateway.currency ?? 'Not returned'}
                                </p>
                              </div>

                              <div className="min-w-0 rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Transaction ID</p>

                                <p className="mt-1 break-all text-sm font-medium text-slate-900">
                                  {gateway.transactionId ?? 'Not returned'}
                                </p>
                              </div>

                              <div className="min-w-0 rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Validation ID</p>

                                <p className="mt-1 break-all text-sm font-medium text-slate-900">
                                  {gateway.validationId ?? 'Not returned'}
                                </p>
                              </div>

                              <div className="min-w-0 rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Bank Transaction ID</p>

                                <p className="mt-1 break-all text-sm font-medium text-slate-900">
                                  {gateway.bankTransactionId ?? 'Not returned'}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Risk Level</p>

                                <p className="mt-1 font-semibold text-slate-900">
                                  {gateway.riskLevel === null
                                    ? 'Unknown'
                                    : gateway.riskLevel === 1
                                      ? 'High'
                                      : 'Low'}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Matching Records</p>

                                <p className="mt-1 font-semibold text-slate-900">
                                  {gateway.matchingRecordCount}
                                </p>
                              </div>

                              <div className="rounded-lg bg-white p-3">
                                <p className="text-xs text-slate-500">Gateway Transaction Date</p>

                                <p className="mt-1 text-sm font-medium text-slate-900">
                                  {formatDate(gateway.transactionDate)}
                                </p>
                              </div>
                            </div>

                            <div className="mt-5">
                              <h5 className="text-sm font-semibold text-slate-800">
                                Reference Matching
                              </h5>

                              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                {[
                                  {
                                    label: 'Transaction / Session Identity',
                                    matched: gateway.identityMatches,
                                  },
                                  {
                                    label: 'Amount',
                                    matched: gateway.amountMatches,
                                  },
                                  {
                                    label: 'Currency',
                                    matched: gateway.currencyMatches,
                                  },
                                  {
                                    label: 'Order / Payment / Buyer References',
                                    matched: gateway.referencesMatch,
                                  },
                                ].map(item => (
                                  <div
                                    key={item.label}
                                    className="flex items-center justify-between gap-3 rounded-lg bg-white p-3"
                                  >
                                    <span className="text-xs text-slate-600">
                                      {item.label}
                                    </span>

                                    <span
                                      className={
                                        'shrink-0 text-xs font-semibold ' +
                                        (item.matched
                                          ? 'text-emerald-700'
                                          : 'text-rose-700')
                                      }
                                    >
                                      {item.matched ? 'Match' : 'Not matched'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {gateway.mismatchReasons.length > 0 && (
                              <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
                                <h5 className="text-sm font-semibold text-amber-950">
                                  Mismatch / Query Details
                                </h5>

                                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-900">
                                  {gateway.mismatchReasons.map((reason, index) => (
                                    <li key={index}>{reason}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {gateway.matches && (
                              <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-900">
                                The returned transaction metadata matches the stored references.
                                This does not by itself establish that the Payment was successful.
                              </p>
                            )}

                            <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Recommended Next Step
                              </p>

                              <p className="mt-1 font-bold text-slate-900">
                                {formatLabel(gatewayQueryResult.recommendedNextStep)}
                              </p>

                              <p className="mt-2 text-sm leading-6 text-slate-600">
                                This is an administrative recommendation only. No Payment,
                                Order, Cart or Audit status was changed.
                              </p>
                            </div>

                            {gatewayQueryResult.order && (
                              <div className="mt-4 text-xs leading-5 text-slate-500">
                                Order status: {formatLabel(gatewayQueryResult.order.orderStatus)}
                                {' · '}
                                Payment status:{' '}
                                {formatLabel(gatewayQueryResult.order.paymentStatus)}
                              </div>
                            )}

                            <p className="mt-4 text-xs leading-5 text-slate-500">
                              {gatewayQueryResult.message}
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </section>
              )}

              {attempt.status === 'expired' &&
                order?.orderStatus === 'expired' &&
                order.paymentStatus === 'expired' &&
                gatewayQueryResult?.attempt.id === attempt.id &&
                gatewayQueryResult.gateway.found &&
                !gatewayQueryResult.gateway.ambiguous &&
                gatewayQueryResult.gateway.matches &&
                gatewayQueryResult.gateway.status === 'PENDING' && (
                  <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                    <h3 className="text-lg font-bold text-amber-950">
                      Hold Pending Payment
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-amber-900">
                      SSLCOMMERZ currently reports PENDING and the transaction references match.
                      Place the expired Order on Payment Review Hold to prevent a new Checkout
                      while this Gateway transaction remains unresolved.
                    </p>

                    <p className="mt-3 text-sm font-medium text-amber-950">
                      Order will remain Expired. Payment Status will become Review Required.
                      This action does not mark the Payment as successful.
                    </p>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-sm font-semibold text-amber-950">
                        Administrative Hold Reason
                      </span>

                      <textarea
                        value={gatewayHoldNote}
                        onChange={event => setGatewayHoldNote(event.target.value)}
                        minLength={20}
                        maxLength={1000}
                        rows={3}
                        disabled={busyAction !== null}
                        placeholder="Explain why this matching Pending Gateway transaction needs to remain on Hold..."
                        className="w-full resize-y rounded-xl border border-amber-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-slate-100"
                      />

                      <span className="mt-1 block text-right text-xs text-amber-800">
                        {gatewayHoldNote.length}/1000 characters
                      </span>
                    </label>

                    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-300 bg-white p-4">
                      <input
                        type="checkbox"
                        checked={gatewayHoldConfirmed}
                        onChange={event => setGatewayHoldConfirmed(event.target.checked)}
                        disabled={busyAction !== null}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-amber-700"
                      />

                      <span className="text-sm leading-6 text-slate-700">
                        I confirm that the Gateway returned a matching PENDING transaction
                        and authorize placing this Order on Payment Review Hold.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleGatewayHold()}
                      disabled={
                        busyAction !== null ||
                        !gatewayHoldConfirmed ||
                        gatewayHoldNote.trim().length < 20
                      }
                      className="mt-4 w-full rounded-xl bg-amber-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === 'gateway-hold'
                        ? 'Verifying Gateway and Applying Hold...'
                        : 'Verify Again & Hold Payment'}
                    </button>
                  </section>
                )}

              {attempt.status === 'expired' &&
                order?.orderStatus === 'expired' &&
                order.paymentStatus === 'review_required' &&
                gatewayQueryResult?.attempt.id === attempt.id &&
                gatewayQueryResult.gateway.found &&
                !gatewayQueryResult.gateway.ambiguous &&
                gatewayQueryResult.gateway.matches &&
                gatewayQueryResult.gateway.status === 'FAILED' && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900">
                      Release Failed Payment Hold
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      SSLCOMMERZ reports a matching FAILED transaction. The server will query
                      the Gateway again and check for other unresolved or already paid Attempts
                      before releasing the Buyer&apos;s Checkout restriction.
                    </p>

                    <label className="mt-4 block">
                      <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Administrative Release Reason
                      </span>

                      <textarea
                        value={gatewayReleaseNote}
                        onChange={event => setGatewayReleaseNote(event.target.value)}
                        minLength={20}
                        maxLength={1000}
                        rows={3}
                        disabled={busyAction !== null}
                        placeholder="Explain why the failed Gateway transaction is safe to release..."
                        className="w-full resize-y rounded-xl border border-slate-300 px-3 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
                      />

                      <span className="mt-1 block text-right text-xs text-slate-400">
                        {gatewayReleaseNote.length}/1000 characters
                      </span>
                    </label>

                    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-slate-50 p-4">
                      <input
                        type="checkbox"
                        checked={gatewayReleaseConfirmed}
                        onChange={event => setGatewayReleaseConfirmed(event.target.checked)}
                        disabled={busyAction !== null}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700"
                      />

                      <span className="text-sm leading-6 text-slate-700">
                        I confirm that SSLCOMMERZ reports FAILED and authorize releasing
                        this Buyer&apos;s Payment Review Hold.
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => void handleGatewayRelease()}
                      disabled={
                        busyAction !== null ||
                        !gatewayReleaseConfirmed ||
                        gatewayReleaseNote.trim().length < 20
                      }
                      className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {busyAction === 'gateway-release'
                        ? 'Verifying Gateway and Releasing Hold...'
                        : 'Verify Again & Release Hold'}
                    </button>
                  </section>
                )}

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

              {(attempt.status === 'paid' || attempt.status === 'refunded') && (
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Refund Management</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        Review previous Refunds, inspect the remaining refundable balance and
                        initiate an explicitly approved Partial or Full Refund.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void loadRefundHistory(attempt.id)}
                      disabled={refundHistoryLoading || busyAction !== null}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {refundHistoryLoading ? 'Refreshing...' : 'Refresh Refund History'}
                    </button>
                  </div>

                  {refundHistoryLoading && !refundHistory && (
                    <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                      Loading Refund History...
                    </p>
                  )}

                  {refundHistoryError && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4">
                      <p className="text-sm text-rose-800">{refundHistoryError}</p>
                      <button
                        type="button"
                        onClick={() => void loadRefundHistory(attempt.id)}
                        className="mt-2 text-sm font-semibold text-rose-800 underline"
                      >
                        Try again
                      </button>
                    </div>
                  )}

                  {refundHistory && (
                    <>
                      <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Original Payment</p>
                          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                            {formatCurrency(refundHistory.originalAmount, refundHistory.currency)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Total Confirmed Refunded</p>
                          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                            {formatCurrency(refundHistory.totalRefunded, refundHistory.currency)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-4">
                          <p className="text-xs text-slate-500">Remaining Refundable</p>
                          <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                            {formatCurrency(refundHistory.remainingRefundable, refundHistory.currency)}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-5 text-slate-500">
                        Amount counted against the Refund limit (completed and in-progress
                        requests): {formatCurrency(refundHistory.reservedAmount, refundHistory.currency)}.
                        Amounts in processing or needs-review states remain reserved until reconciled.
                      </p>

                      {attempt.status === 'paid' && refundHistory.remainingRefundable > 0 && (
                        <form onSubmit={handleInitiateRefund} className="mt-5 space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                          <div>
                            <h4 className="font-bold text-amber-950">Initiate a Refund</h4>
                            <p className="mt-1 text-sm leading-6 text-amber-900">
                              Refunds can only be initiated for a paid Order with a validated
                              SSLCOMMERZ transaction and a recorded Bank Transaction ID.
                            </p>
                          </div>

                          <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                              Refund Amount ({refundHistory.currency})
                            </span>
                            <input
                              type="number"
                              inputMode="decimal"
                              min="0.01"
                              max={refundHistory.remainingRefundable.toFixed(2)}
                              step="0.01"
                              value={refundAmount}
                              onChange={event => {
                                setRefundAmount(event.target.value);
                              }}
                              disabled={busyAction !== null}
                              required
                              placeholder={`Up to ${refundHistory.remainingRefundable.toFixed(2)}`}
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-slate-100"
                            />
                          </label>

                          <label className="block">
                            <span className="mb-1.5 block text-sm font-semibold text-slate-700">
                              Administrative Refund Reason
                            </span>
                            <textarea
                              value={refundReason}
                              onChange={event => {
                                setRefundReason(event.target.value);
                              }}
                              minLength={20}
                              maxLength={255}
                              rows={3}
                              required
                              disabled={busyAction !== null}
                              placeholder="Explain why this Partial or Full Refund is approved..."
                              className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100 disabled:bg-slate-100"
                            />
                            <span className="mt-1 block text-right text-xs text-slate-500">
                              {refundReason.trim().length}/255 characters (minimum 20)
                            </span>
                          </label>

                          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-white p-4">
                            <input
                              type="checkbox"
                              checked={refundConfirmed}
                              onChange={event => setRefundConfirmed(event.target.checked)}
                              disabled={busyAction !== null}
                              className="mt-0.5 h-4 w-4 shrink-0 accent-amber-700"
                            />
                            <span className="text-sm leading-6 text-slate-700">
                              I have verified this request and authorize sending this Refund to
                              SSLCOMMERZ. I understand the request may not be reversible.
                            </span>
                          </label>

                          <button
                            type="submit"
                            disabled={
                              busyAction !== null ||
                              !refundConfirmed ||
                              !attempt.validationId ||
                              !attempt.bankTransactionId ||
                              !Number.isFinite(Number(refundAmount)) ||
                              Number(refundAmount) <= 0 ||
                              Math.round(Number(refundAmount) * 100) > Math.round(refundHistory.remainingRefundable * 100) ||
                              refundReason.trim().length < 20 ||
                              refundReason.trim().length > 255 ||
                              order?.paymentStatus !== 'paid'
                            }
                            className="w-full rounded-xl bg-amber-800 px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-900 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {busyAction === 'refund-initiate'
                              ? 'Submitting Refund Request...'
                              : 'Confirm & Initiate Refund'}
                          </button>

                          {(!attempt.validationId || !attempt.bankTransactionId) && (
                            <p className="text-sm text-rose-700">
                              Refund initiation is disabled because the required Gateway Validation
                              ID or Bank Transaction ID is missing.
                            </p>
                          )}

                          {order?.paymentStatus !== 'paid' && (
                            <p className="text-sm text-rose-700">
                              The Order is not currently marked as paid. Refund initiation is blocked.
                            </p>
                          )}
                        </form>
                      )}

                      {attempt.status === 'refunded' && (
                        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">
                          This Payment Attempt is fully refunded. No further Refund can be initiated.
                        </p>
                      )}

                      <div className="mt-6">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="font-semibold text-slate-900">Refund History</h4>
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                            {refundHistory.items.length} records
                          </span>
                        </div>

                        {!refundHistory.items.length ? (
                          <p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                            No Refund requests have been recorded for this Payment Attempt.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-3">
                            {refundHistory.items.map(refund => (
                              <article key={refund.id} className="rounded-xl border border-slate-200 p-4">
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="font-bold tabular-nums text-slate-900">
                                      {formatCurrency(refund.amount, refund.currency)}
                                    </p>
                                    <p className="mt-1 break-all text-xs text-slate-500">
                                      Refund Transaction: {refund.refundTransactionId}
                                    </p>
                                  </div>
                                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClasses(refund.status)}`}>
                                    {formatLabel(refund.status)}
                                  </span>
                                </div>

                                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                                  {refund.reason}
                                </p>

                                <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2">
                                  <p className="break-all">Gateway Refund Reference: {refund.refundReferenceId ?? 'Not available'}</p>
                                  <p>Gateway Status: {refund.gatewayStatus ?? 'Not available'}</p>
                                  <p>Created: {formatDate(refund.createdAt)}</p>
                                  <p>Completed: {formatDate(refund.completedAt)}</p>
                                </div>

                                {refund.errorReason && (
                                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                                    {refund.errorReason}
                                  </p>
                                )}

                                {refund.refundReferenceId &&
                                  (refund.status === 'processing' || refund.status === 'needs_review') && (
                                    <button
                                      type="button"
                                      onClick={() => void handleCheckRefundStatus(refund)}
                                      disabled={busyAction !== null}
                                      className="mt-4 rounded-lg border border-blue-300 px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {busyAction === 'refund-status' ? 'Checking Gateway...' : 'Check Gateway Refund Status'}
                                    </button>
                                  )}

                                {refund.status === 'needs_review' && !refund.refundReferenceId && (
                                  <p className="mt-3 text-sm font-medium text-amber-800">
                                    No Gateway Refund Reference is available. Do not retry this Refund
                                    automatically; reconcile it with SSLCOMMERZ before releasing the reserved amount.
                                  </p>
                                )}
                              </article>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </section>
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

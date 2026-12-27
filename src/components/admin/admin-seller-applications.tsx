'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000').replace(
  /\/$/,
  '',
);

const PAGE_SIZE = 10;

type ApplicationStatus = 'pending' | 'approved' | 'rejected';
type StatusFilter = ApplicationStatus | 'all';

interface ApplicationItem {
  userId: string;

  applicant: {
    name: string;
    email: string;
    role: string;
    accountStatus: string;
  };

  application: {
    storeName: string;
    storeDescription: string;
    contactEmail: string | null;
    contactPhone: string | null;
    status: ApplicationStatus;
    appliedAt: string;
    reviewedAt: string | null;
    reviewedBy: string | null;
    rejectionReason: string | null;
  };
}

interface Pagination {
  total: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

interface ApplicationListData {
  applications: ApplicationItem[];
  pagination: Pagination;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    credentials: 'include',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!response.ok || !payload?.success || payload.data === undefined) {
    throw new Error(payload?.message || `Request failed with status ${response.status}.`);
  }

  return payload.data;
}

function formatDate(value: string | null): string {
  if (!value) {
    return 'Not available';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusStyle(status: ApplicationStatus): string {
  switch (status) {
    case 'pending':
      return 'bg-amber-100 text-amber-800';
    case 'approved':
      return 'bg-teal-100 text-teal-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
  }
}

export default function AdminSellerApplications() {
  const [applications, setApplications] = useState<ApplicationItem[]>([]);

  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    currentPage: 1,
    pageSize: PAGE_SIZE,
    totalPages: 0,
  });

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');

  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [approveTargetId, setApproveTargetId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const query = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      const data = await apiRequest<ApplicationListData>(
        `/api/admin/seller-applications?${query.toString()}`,
      );

      setApplications(data.applications);
      setPagination(data.pagination);
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to retrieve Seller applications.';

      setError(message);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  async function handleApprove(userId: string) {
    try {
      setBusyUserId(userId);

      await apiRequest(
        `/api/admin/seller-applications/${encodeURIComponent(userId)}/approve`,
        'PATCH',
      );

      toast.success('Seller application approved.', {
        description: 'The applicant now has Seller account permissions.',
      });

      setApproveTargetId(null);

      await loadApplications();
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error ? caughtError.message : 'Unable to approve this application.',
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleReject(event: FormEvent<HTMLFormElement>, userId: string) {
    event.preventDefault();

    const reason = rejectionReason.trim();

    if (reason.length < 10 || reason.length > 500) {
      toast.warning('Rejection reason must contain between 10 and 500 characters.');
      return;
    }

    try {
      setBusyUserId(userId);

      await apiRequest(
        `/api/admin/seller-applications/${encodeURIComponent(userId)}/reject`,
        'PATCH',
        { reason },
      );

      toast.success('Seller application rejected.', {
        description: 'The applicant will remain a Buyer.',
      });

      setRejectTargetId(null);
      setRejectionReason('');

      await loadApplications();
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error ? caughtError.message : 'Unable to reject this application.',
      );
    } finally {
      setBusyUserId(null);
    }
  }

  function handleFilterChange(value: StatusFilter) {
    setStatusFilter(value);
    setPage(1);
  }

  const maximumPages = Math.max(1, pagination.totalPages);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Marketplace Administration
          </p>

          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#101b32]">
            Seller Applications
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">
            Review creator applications and approve or reject requests using the applicant&apos;s
            submitted store information.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadApplications()}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Applications in this view
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[#101b32]">{pagination.total}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Current Page
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[#101b32]">{pagination.currentPage}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Total Pages
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[#101b32]">{pagination.totalPages}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-bold text-[#101b32]">Application Review Queue</h3>
            <p className="mt-1 text-xs text-slate-500">
              Filter applications by their current review status.
            </p>
          </div>

          <select
            value={statusFilter}
            onChange={event => handleFilterChange(event.target.value as StatusFilter)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-teal-500"
          >
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All Applications</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="font-bold text-red-900">Could not load Seller applications</p>
          <p className="mt-2 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => void loadApplications()}
            className="mt-4 text-sm font-bold text-red-900 underline"
          >
            Try Again
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
          <p className="mt-4 text-sm text-slate-500">Loading Seller applications...</p>
        </div>
      ) : !error && applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="text-3xl text-slate-300">◇</div>

          <h3 className="mt-4 text-lg font-bold text-[#101b32]">No Applications Found</h3>

          <p className="mt-2 text-sm text-slate-500">
            There are no applications matching the selected status.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {applications.map(item => {
            const isPending = item.application.status === 'pending';
            const isBusy = busyUserId === item.userId;

            return (
              <article
                key={item.userId}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#101b32]">
                        {item.application.storeName}
                      </h3>

                      <span
                        className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide ${statusStyle(item.application.status)}`}
                      >
                        {item.application.status}
                      </span>
                    </div>

                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      {item.applicant.name}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">{item.applicant.email}</p>
                  </div>

                  <div className="text-left text-xs text-slate-400 sm:text-right">
                    <p>Submitted</p>
                    <p className="mt-1 font-semibold text-slate-600">
                      {formatDate(item.application.appliedAt)}
                    </p>

                    <p className="mt-2">Account: {item.applicant.accountStatus}</p>
                  </div>
                </div>

                <div className="p-5">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400">
                    Store Description
                  </h4>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                    {item.application.storeDescription}
                  </p>

                  <div className="mt-5 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-400">Contact Email</p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-700">
                        {item.application.contactEmail || 'Not provided'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Contact Phone</p>
                      <p className="mt-1 text-sm font-medium text-slate-700">
                        {item.application.contactPhone || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {item.application.rejectionReason && (
                    <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-4">
                      <p className="text-xs font-bold text-red-800">Previous Rejection Reason</p>
                      <p className="mt-2 text-sm leading-6 text-red-700">
                        {item.application.rejectionReason}
                      </p>
                    </div>
                  )}

                  {isPending && (
                    <div className="mt-6 border-t border-slate-100 pt-5">
                      {approveTargetId === item.userId ? (
                        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4">
                          <p className="text-sm font-semibold text-teal-900">
                            Approve this Seller application?
                          </p>

                          <p className="mt-2 text-xs leading-6 text-teal-800">
                            This action changes the applicant&apos;s account role from Buyer to
                            Seller.
                          </p>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => void handleApprove(item.userId)}
                              disabled={isBusy}
                              className="rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
                            >
                              {isBusy ? 'Approving...' : 'Confirm Approval'}
                            </button>

                            <button
                              type="button"
                              onClick={() => setApproveTargetId(null)}
                              disabled={isBusy}
                              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : rejectTargetId === item.userId ? (
                        <form
                          onSubmit={event => void handleReject(event, item.userId)}
                          className="rounded-xl border border-red-200 bg-red-50 p-4"
                        >
                          <label
                            htmlFor={`rejection-${item.userId}`}
                            className="text-sm font-bold text-red-900"
                          >
                            Rejection Reason *
                          </label>

                          <textarea
                            id={`rejection-${item.userId}`}
                            value={rejectionReason}
                            onChange={event => setRejectionReason(event.target.value)}
                            rows={4}
                            minLength={10}
                            maxLength={500}
                            required
                            disabled={isBusy}
                            placeholder="Explain why this application cannot be approved..."
                            className="mt-3 w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm leading-6 text-slate-700 outline-none focus:border-red-400"
                          />

                          <p className="mt-2 text-xs text-red-700">
                            {rejectionReason.length}/500 characters. Minimum 10 characters.
                          </p>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="submit"
                              disabled={isBusy || rejectionReason.trim().length < 10}
                              className="rounded-lg bg-red-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50"
                            >
                              {isBusy ? 'Rejecting...' : 'Confirm Rejection'}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setRejectTargetId(null);
                                setRejectionReason('');
                              }}
                              disabled={isBusy}
                              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectTargetId(null);
                              setApproveTargetId(item.userId);
                            }}
                            className="rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
                          >
                            Approve Seller
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setApproveTargetId(null);
                              setRejectTargetId(item.userId);
                              setRejectionReason('');
                            }}
                            className="rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-700 transition hover:bg-red-50"
                          >
                            Reject Application
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {!isPending && item.application.reviewedAt && (
                    <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                      Reviewed: {formatDate(item.application.reviewedAt)}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500">
          Page {pagination.currentPage} of {maximumPages} · {pagination.total} applications
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage(current => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            Previous
          </button>

          <button
            type="button"
            onClick={() => setPage(current => Math.min(maximumPages, current + 1))}
            disabled={page >= maximumPages || loading}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}

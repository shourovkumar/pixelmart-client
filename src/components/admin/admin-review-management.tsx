'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface AdminReview {
  id: string;
  productId: string;
  productName: string;
  productStatus: string;
  buyerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  status: 'published' | 'hidden';
  createdAt: string;
  updatedAt: string;
}

interface ReviewPagination {
  total: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
}

interface AdminReviewData {
  reviews: AdminReview[];
  pagination: ReviewPagination;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

type ReviewStatusFilter = 'all' | 'published' | 'hidden';
type RatingFilter = 'all' | '1' | '2' | '3' | '4' | '5';

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function ReviewStars({ rating }: { rating: number }) {
  return (
    <span
      aria-label={`${rating} out of 5 stars`}
      className="text-sm tracking-wider text-amber-500"
    >
      {'★'.repeat(Math.max(0, Math.min(5, rating)))}
      <span className="text-slate-200">
        {'★'.repeat(Math.max(0, 5 - rating))}
      </span>
    </span>
  );
}

function ReviewStatus({
  status,
}: {
  status: 'published' | 'hidden';
}) {
  return status === 'published' ? (
    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
      Published
    </span>
  ) : (
    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800">
      Hidden
    </span>
  );
}

export default function AdminReviewManagement() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);

  const [pagination, setPagination] = useState<ReviewPagination>({
    total: 0,
    currentPage: 1,
    pageSize: 10,
    totalPages: 0,
  });

  const [page, setPage] = useState(1);

  const [statusFilter, setStatusFilter] =
    useState<ReviewStatusFilter>('all');

  const [ratingFilter, setRatingFilter] =
    useState<RatingFilter>('all');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);
  const [moderatingReviewId, setModeratingReviewId] =
    useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAdminReviews() {
      setLoading(true);
      setError('');

      try {
        const query = new URLSearchParams({
          page: String(page),
          limit: '10',
        });

        if (statusFilter !== 'all') {
          query.set('status', statusFilter);
        }

        if (ratingFilter !== 'all') {
          query.set('rating', ratingFilter);
        }

        const response = await fetch(
          `${API_BASE_URL}/api/reviews/admin?${query.toString()}`,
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
          (await response.json()) as ApiResponse<AdminReviewData>;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(
            result.message ?? 'Unable to retrieve marketplace reviews.',
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        setReviews(result.data.reviews ?? []);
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
            : 'Something went wrong while loading reviews.';

        setError(message);

        toast.error('Could not load marketplace reviews', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadAdminReviews();

    return () => controller.abort();
  }, [page, statusFilter, ratingFilter, refreshKey]);

  function refreshReviews() {
    setRefreshKey(current => current + 1);
    toast.info('Refreshing marketplace reviews...');
  }

  function handleStatusFilter(value: ReviewStatusFilter) {
    setStatusFilter(value);
    setPage(1);
  }

  function handleRatingFilter(value: RatingFilter) {
    setRatingFilter(value);
    setPage(1);
  }

  async function handleModeration(
    review: AdminReview,
    nextStatus: 'published' | 'hidden',
  ) {
    if (moderatingReviewId) {
      return;
    }

    try {
      setModeratingReviewId(review.id);

      const response = await fetch(
        `${API_BASE_URL}/api/reviews/admin/${encodeURIComponent(review.productId)}/${encodeURIComponent(review.id)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          review: {
            id: string;
            status: 'published' | 'hidden';
          };
        }>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? 'Unable to moderate this review.',
        );
      }

      toast.success(
        nextStatus === 'published'
          ? 'Review published successfully.'
          : 'Review hidden successfully.',
      );

      // Reload the filtered list so the current view stays accurate.
      setRefreshKey(current => current + 1);
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to update review status.',
      );
    } finally {
      setModeratingReviewId(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
            Marketplace trust &amp; safety
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Review Management
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review customer feedback, verify publication status and moderate
            product reviews across the marketplace.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshReviews}
          disabled={loading || Boolean(moderatingReviewId)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-violet-600 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">↻</span>
          Refresh reviews
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Matching reviews
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            {loading ? '—' : pagination.total}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Total reviews matching your filters
          </p>
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Reviews on this page
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            {loading ? '—' : reviews.length}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Maximum 10 reviews per page
          </p>
        </article>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h3 className="font-bold text-slate-950">
              Moderation filters
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Find reviews by their publication status or customer rating.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">
              Publication status

              <select
                value={statusFilter}
                onChange={event =>
                  handleStatusFilter(
                    event.target.value as ReviewStatusFilter,
                  )
                }
                className="mt-2 block min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                <option value="all">All statuses</option>
                <option value="published">Published</option>
                <option value="hidden">Hidden</option>
              </select>
            </label>

            <label className="text-xs font-semibold text-slate-600">
              Customer rating

              <select
                value={ratingFilter}
                onChange={event =>
                  handleRatingFilter(event.target.value as RatingFilter)
                }
                className="mt-2 block min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              >
                <option value="all">All ratings</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load marketplace reviews.
          </p>

          <p className="mt-1 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={refreshReviews}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : loading && reviews.length === 0 ? (
        <div
          aria-label="Loading marketplace reviews"
          className="space-y-4"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map(review => {
            const isBusy = moderatingReviewId === review.id;

            const nextStatus =
              review.status === 'published' ? 'hidden' : 'published';

            return (
              <article
                key={`${review.productId}-${review.id}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <Link
                      href={`/products/${encodeURIComponent(review.productId)}`}
                      className="text-base font-bold text-slate-950 transition hover:text-violet-700"
                    >
                      {review.productName}
                    </Link>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <ReviewStars rating={review.rating} />

                      <span className="text-xs font-semibold text-slate-600">
                        {review.rating}/5
                      </span>

                      <ReviewStatus status={review.status} />

                      {review.verifiedPurchase && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                          Verified Purchase
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        Buyer: {review.buyerName || 'Verified Buyer'}
                      </span>

                      <span>
                        Product: {review.productStatus}
                      </span>
                    </div>
                  </div>

                  <time
                    dateTime={review.createdAt}
                    className="shrink-0 text-xs text-slate-400"
                  >
                    {formatDate(review.createdAt)}
                  </time>
                </div>

                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Customer feedback
                  </p>

                  <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-700">
                    {review.comment}
                  </p>
                </div>

                <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                  <p className="text-xs text-slate-400">
                    Updated {formatDate(review.updatedAt || review.createdAt)}
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      void handleModeration(review, nextStatus)
                    }
                    disabled={Boolean(moderatingReviewId)}
                    className={`min-h-10 rounded-xl px-5 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      nextStatus === 'hidden'
                        ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'bg-violet-700 text-white hover:bg-violet-800'
                    }`}
                  >
                    {isBusy
                      ? 'Updating...'
                      : nextStatus === 'hidden'
                        ? 'Hide Review'
                        : 'Publish Review'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-3xl text-violet-700">
            ☆
          </div>

          <h3 className="mt-4 font-bold text-slate-900">
            No matching reviews
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Buyer-submitted product reviews will appear here for
            administrative moderation.
          </p>

          {(statusFilter !== 'all' || ratingFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setRatingFilter('all');
                setPage(1);
              }}
              className="mt-5 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-xs font-bold text-violet-800 hover:bg-violet-50"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Page {pagination.currentPage} of {pagination.totalPages}
            {' · '}
            {pagination.total} matching reviews
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage(current => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              onClick={() =>
                setPage(current =>
                  Math.min(pagination.totalPages, current + 1),
                )
              }
              disabled={
                loading || page >= pagination.totalPages
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <p className="text-xs leading-5 text-slate-500">
        Hiding a review removes it from public product feedback and
        recalculates the product rating. Publishing makes it publicly visible
        again.
      </p>
    </section>
  );
}

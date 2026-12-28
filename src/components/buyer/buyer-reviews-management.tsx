'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface BuyerReview {
  id: string;
  productId: string;
  productName: string;
  thumbnailUrl?: string;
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

interface ReviewListData {
  reviews: BuyerReview[];
  pagination: ReviewPagination;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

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

export default function BuyerReviewsManagement() {
  const [reviews, setReviews] = useState<BuyerReview[]>([]);
  const [pagination, setPagination] = useState<ReviewPagination>({
    total: 0,
    currentPage: 1,
    pageSize: 10,
    totalPages: 0,
  });

  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState('');

  const [savingReviewId, setSavingReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadReviews = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError('');

    try {
      const query = new URLSearchParams({
        page: String(page),
        limit: '10',
      });

      const response = await fetch(
        `${API_BASE_URL}/api/reviews/mine?${query.toString()}`,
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

      const result =
        (await response.json()) as ApiResponse<ReviewListData>;

      if (!response.ok || !result.success || !result.data) {
        throw new Error(
          result.message ?? 'Unable to retrieve your reviews.',
        );
      }

      if (signal.aborted) {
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
          : 'Something went wrong while loading your reviews.';

      setError(message);

      toast.error('Could not load your reviews', {
        description: message,
      });
    } finally {
      if (!signal.aborted) {
        setLoading(false);
      }
    }
  }, [page]);

  useEffect(() => {
    const controller = new AbortController();

    void loadReviews(controller.signal);

    return () => controller.abort();
  }, [loadReviews, refreshKey]);

  function startEditing(review: BuyerReview) {
    setEditingReviewId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment);
    setConfirmDeleteId(null);
  }

  function cancelEditing() {
    setEditingReviewId(null);
    setEditRating(5);
    setEditComment('');
  }

  async function handleSaveReview(
    event: FormEvent<HTMLFormElement>,
    review: BuyerReview,
  ) {
    event.preventDefault();

    if (editComment.trim().length < 10) {
      toast.warning('Your review must contain at least 10 characters.');
      return;
    }

    try {
      setSavingReviewId(review.id);

      const response = await fetch(
        `${API_BASE_URL}/api/reviews/products/${encodeURIComponent(review.productId)}/${encodeURIComponent(review.id)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            rating: editRating,
            comment: editComment.trim(),
          }),
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          review: BuyerReview;
        }>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? 'Unable to update your review.',
        );
      }

      toast.success('Your review was updated successfully.');

      cancelEditing();
      setRefreshKey(current => current + 1);
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to update your review.',
      );
    } finally {
      setSavingReviewId(null);
    }
  }

  async function handleDeleteReview(review: BuyerReview) {
    try {
      setDeletingReviewId(review.id);

      const response = await fetch(
        `${API_BASE_URL}/api/reviews/products/${encodeURIComponent(review.productId)}/${encodeURIComponent(review.id)}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const result =
        (await response.json()) as ApiResponse<{
          deleted: boolean;
        }>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? 'Unable to delete your review.',
        );
      }

      toast.success('Your review was deleted successfully.');

      setConfirmDeleteId(null);

      // Move to the previous page when the deleted review
      // was the last item on the current page.
      if (reviews.length === 1 && page > 1) {
        setPage(current => current - 1);
      } else {
        setRefreshKey(current => current + 1);
      }
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to delete your review.',
      );
    } finally {
      setDeletingReviewId(null);
    }
  }

  function refreshReviews() {
    setRefreshKey(current => current + 1);
    toast.info('Refreshing your reviews...');
  }

  return (
    <section
      id="my-reviews"
      className="scroll-mt-8 space-y-6"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            Buyer workspace
          </p>

          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
            My Reviews
          </h2>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage your product feedback, update ratings and review your
            published or hidden submissions.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshReviews}
          disabled={loading}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-hidden="true">↻</span>
          Refresh reviews
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total submitted reviews
          </p>

          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            {loading ? '—' : pagination.total}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Your product feedback submissions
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
            Showing up to {pagination.pageSize} reviews per page
          </p>
        </article>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-semibold text-red-800">
            Unable to load your reviews.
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
          aria-label="Loading your reviews"
          className="space-y-4"
        >
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map(review => {
            const isEditing = editingReviewId === review.id;
            const isSaving = savingReviewId === review.id;
            const isDeleting = deletingReviewId === review.id;
            const isConfirmingDelete = confirmDeleteId === review.id;

            return (
              <article
                key={review.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <Link
                        href={`/products/${encodeURIComponent(review.productId)}`}
                        className="text-base font-bold leading-6 text-slate-900 transition hover:text-teal-700"
                      >
                        {review.productName || 'Product'}
                      </Link>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <ReviewStars rating={review.rating} />

                        <span className="text-xs font-semibold text-slate-600">
                          {review.rating}/5
                        </span>

                        {review.verifiedPurchase && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                            Verified Purchase
                          </span>
                        )}

                        {review.status === 'published' ? (
                          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
                            Published
                          </span>
                        ) : (
                          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                            Hidden by Admin
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs text-slate-400">
                        Submitted {formatDate(review.createdAt)}
                        {review.updatedAt &&
                        review.updatedAt !== review.createdAt
                          ? ` · Updated ${formatDate(review.updatedAt)}`
                          : ''}
                      </p>
                    </div>

                    <Link
                      href={`/products/${encodeURIComponent(review.productId)}`}
                      className="shrink-0 text-xs font-semibold text-teal-700 hover:text-teal-900"
                    >
                      View Product →
                    </Link>
                  </div>

                  {!isEditing ? (
                    <p className="mt-5 whitespace-pre-line text-sm leading-7 text-slate-600">
                      {review.comment}
                    </p>
                  ) : null}

                  {!isEditing ? (
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => startEditing(review)}
                        disabled={Boolean(savingReviewId || deletingReviewId)}
                        className="rounded-lg border border-teal-200 bg-white px-4 py-2 text-xs font-bold text-teal-800 transition hover:bg-teal-50 disabled:opacity-50"
                      >
                        Edit Review
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(review.id);
                          setEditingReviewId(null);
                        }}
                        disabled={Boolean(savingReviewId || deletingReviewId)}
                        className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete Review
                      </button>
                    </div>
                  ) : null}

                  {isEditing && (
                    <form
                      onSubmit={event => void handleSaveReview(event, review)}
                      className="mt-5 border-t border-slate-100 pt-5"
                    >
                      <h3 className="text-sm font-bold text-slate-900">
                        Edit your feedback
                      </h3>

                      <label
                        htmlFor={`buyer-review-rating-${review.id}`}
                        className="mt-4 block text-xs font-semibold text-slate-700"
                      >
                        Rating
                      </label>

                      <select
                        id={`buyer-review-rating-${review.id}`}
                        value={editRating}
                        onChange={event =>
                          setEditRating(Number(event.target.value))
                        }
                        disabled={isSaving}
                        className="mt-2 w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                      >
                        <option value={5}>★★★★★ — Excellent (5)</option>
                        <option value={4}>★★★★☆ — Very Good (4)</option>
                        <option value={3}>★★★☆☆ — Good (3)</option>
                        <option value={2}>★★☆☆☆ — Fair (2)</option>
                        <option value={1}>★☆☆☆☆ — Poor (1)</option>
                      </select>

                      <label
                        htmlFor={`buyer-review-comment-${review.id}`}
                        className="mt-4 block text-xs font-semibold text-slate-700"
                      >
                        Comment
                      </label>

                      <textarea
                        id={`buyer-review-comment-${review.id}`}
                        value={editComment}
                        onChange={event => setEditComment(event.target.value)}
                        rows={4}
                        minLength={10}
                        maxLength={1500}
                        required
                        disabled={isSaving}
                        className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                      />

                      <p className="mt-2 text-right text-xs text-slate-400">
                        {editComment.length}/1500
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={
                            isSaving ||
                            editComment.trim().length < 10
                          }
                          className="rounded-lg bg-[#101b32] px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isSaving ? 'Saving...' : 'Save Changes'}
                        </button>

                        <button
                          type="button"
                          onClick={cancelEditing}
                          disabled={isSaving}
                          className="rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {isConfirmingDelete && (
                    <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                      <p className="text-sm font-semibold text-red-900">
                        Delete this review?
                      </p>

                      <p className="mt-1 text-xs leading-5 text-red-700">
                        This action cannot be undone. The product rating
                        will be recalculated automatically.
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(review)}
                          disabled={isDeleting}
                          className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {isDeleting ? 'Deleting...' : 'Yes, delete'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
            ☆
          </div>

          <h3 className="mt-4 font-bold text-slate-900">
            You have not submitted any reviews yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            After purchasing and completing payment for a product, visit its
            details page to share your feedback.
          </p>

          <Link
            href="/products"
            className="mt-5 inline-flex rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Explore Products
          </Link>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            Page {pagination.currentPage} of {pagination.totalPages}
            {' · '}
            {pagination.total} total reviews
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage(current => Math.max(1, current - 1))}
              disabled={loading || pagination.currentPage <= 1}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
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
                loading ||
                pagination.currentPage >= pagination.totalPages
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

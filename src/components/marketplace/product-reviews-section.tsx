'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useCart } from '../cart/cart-provider';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface ProductReview {
  id: string;
  productId?: string;
  productName?: string;
  buyerName?: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  status?: 'published' | 'hidden';
  createdAt: string;
  updatedAt?: string;
}

interface ReviewSummary {
  averageRating: number;
  reviewCount: number;
}

interface ProductReviewsSectionProps {
  productId: string;
  onSummaryChange: (summary: ReviewSummary) => void;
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

function RatingStars({ rating }: { rating: number }) {
  return (
    <span
      aria-label={`${rating} out of 5 stars`}
      className="tracking-wider text-amber-500"
    >
      {'★'.repeat(Math.max(0, Math.min(5, rating)))}
      <span className="text-slate-200">
        {'★'.repeat(Math.max(0, 5 - rating))}
      </span>
    </span>
  );
}

export default function ProductReviewsSection({
  productId,
  onSummaryChange,
}: ProductReviewsSectionProps) {
  const router = useRouter();
  const { accountRole, accountChecked } = useCart();

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    averageRating: 0,
    reviewCount: 0,
  });

  const [myReview, setMyReview] = useState<ProductReview | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setLoading(true);
      setLoadError('');

      try {
        const publicResponse = await fetch(
          `${API_BASE_URL}/api/reviews/products/${encodeURIComponent(productId)}?page=1&limit=20`,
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

        const publicResult =
          (await publicResponse.json()) as ApiResponse<{
            reviews: ProductReview[];
            summary: ReviewSummary;
          }>;

        if (!publicResponse.ok || !publicResult.success || !publicResult.data) {
          throw new Error(
            publicResult.message ?? 'Unable to load product reviews.',
          );
        }

        if (controller.signal.aborted) {
          return;
        }

        const nextSummary = publicResult.data.summary;

        setReviews(publicResult.data.reviews ?? []);
        setSummary(nextSummary);
        onSummaryChange(nextSummary);

        // Load the authenticated Buyer's own review.
        // The API also returns hidden reviews belonging to that Buyer.
        if (accountChecked && accountRole === 'buyer') {
          const mineResponse = await fetch(
            `${API_BASE_URL}/api/reviews/mine?page=1&limit=50`,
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

          const mineResult =
            (await mineResponse.json()) as ApiResponse<{
              reviews: ProductReview[];
            }>;

          if (controller.signal.aborted) {
            return;
          }

          if (mineResponse.ok && mineResult.success) {
            const ownReview =
              mineResult.data?.reviews.find(
                review => review.productId === productId,
              ) ?? null;

            setMyReview(ownReview);

            if (ownReview) {
              setRating(ownReview.rating);
              setComment(ownReview.comment);
            }
          } else {
            setMyReview(null);
          }
        } else {
          setMyReview(null);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        const message =
          error instanceof Error
            ? error.message
            : 'Unable to load reviews.';

        setLoadError(message);
        toast.error('Could not load product reviews', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadReviews();

    return () => controller.abort();
  }, [
    productId,
    accountRole,
    accountChecked,
    refreshKey,
    onSummaryChange,
  ]);

  async function handleSubmitReview(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!accountChecked) {
      toast.info('Checking your account. Please try again.');
      return;
    }

    if (!accountRole) {
      router.push(
        `/login?callbackURL=${encodeURIComponent(`/products/${productId}`)}`,
      );
      return;
    }

    if (accountRole !== 'buyer') {
      toast.error('Only Buyer accounts can submit product reviews.');
      return;
    }

    if (comment.trim().length < 10) {
      toast.warning('Your review must contain at least 10 characters.');
      return;
    }

    try {
      setSaving(true);

      const isUpdate = Boolean(myReview && editing);

      const endpoint = isUpdate
        ? `${API_BASE_URL}/api/reviews/products/${productId}/${myReview!.id}`
        : `${API_BASE_URL}/api/reviews/products/${productId}`;

      const response = await fetch(endpoint, {
        method: isUpdate ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
        }),
      });

      const result =
        (await response.json()) as ApiResponse<{
          review: ProductReview;
        }>;

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ?? 'Unable to submit your review.',
        );
      }

      toast.success(
        isUpdate
          ? 'Your review was updated successfully.'
          : 'Your review was submitted successfully.',
      );

      setEditing(false);
      setComment('');
      setRating(5);
      setRefreshKey(current => current + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to save your review.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteReview() {
    if (!myReview) {
      return;
    }

    try {
      setDeleting(true);

      const response = await fetch(
        `${API_BASE_URL}/api/reviews/products/${productId}/${myReview.id}`,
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

      setMyReview(null);
      setComment('');
      setRating(5);
      setEditing(false);
      setConfirmDelete(false);

      toast.success('Your review was deleted successfully.');

      setRefreshKey(current => current + 1);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to delete your review.',
      );
    } finally {
      setDeleting(false);
    }
  }

  const visibleReviews = reviews.filter(
    review => review.id !== myReview?.id,
  );

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
              Customer feedback
            </p>

            <h2 className="mt-2 text-2xl font-bold text-[#101b32]">
              Product Reviews
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Feedback from customers who purchased this product.
            </p>
          </div>

          <div className="rounded-2xl bg-amber-50 px-5 py-4">
            <p className="text-2xl font-extrabold text-amber-600">
              ★ {summary.averageRating.toFixed(1)}
              <span className="ml-1 text-sm font-medium text-slate-500">
                / 5
              </span>
            </p>

            <p className="mt-1 text-xs font-medium text-slate-500">
              {summary.reviewCount}{' '}
              {summary.reviewCount === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        </div>

        {/* Buyer's own review */}
        {myReview && !editing && (
          <div className="mt-6 rounded-2xl border border-teal-200 bg-teal-50/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Your Review
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <RatingStars rating={myReview.rating} />

                  {myReview.verifiedPurchase && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
                      Verified Purchase
                    </span>
                  )}

                  {myReview.status === 'hidden' && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                      Hidden by Admin
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="rounded-lg border border-teal-300 bg-white px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-50"
                >
                  Edit
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">
              {myReview.comment}
            </p>

            <p className="mt-3 text-xs text-slate-400">
              Updated: {formatDate(myReview.updatedAt ?? myReview.createdAt)}
            </p>

            {confirmDelete && (
              <div className="mt-4 rounded-xl border border-red-200 bg-white p-4">
                <p className="text-sm font-semibold text-slate-800">
                  Delete your review?
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  This action cannot be undone.
                </p>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDeleteReview()}
                    disabled={deleting}
                    className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {deleting ? 'Deleting...' : 'Yes, delete'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Create or edit form */}
        {accountChecked && accountRole === 'buyer' && (!myReview || editing) && (
          <form
            onSubmit={handleSubmitReview}
            className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <h3 className="font-bold text-slate-900">
              {editing ? 'Edit Your Review' : 'Write a Review'}
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Only Buyers with a successfully paid and completed purchase can
              submit a review.
            </p>

            <label
              htmlFor="product-review-rating"
              className="mt-5 block text-sm font-semibold text-slate-700"
            >
              Your Rating
            </label>

            <select
              id="product-review-rating"
              value={rating}
              onChange={event => setRating(Number(event.target.value))}
              className="mt-2 w-full max-w-xs rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            >
              <option value={5}>★★★★★ — Excellent (5)</option>
              <option value={4}>★★★★☆ — Very Good (4)</option>
              <option value={3}>★★★☆☆ — Good (3)</option>
              <option value={2}>★★☆☆☆ — Fair (2)</option>
              <option value={1}>★☆☆☆☆ — Poor (1)</option>
            </select>

            <label
              htmlFor="product-review-comment"
              className="mt-5 block text-sm font-semibold text-slate-700"
            >
              Your Feedback
            </label>

            <textarea
              id="product-review-comment"
              value={comment}
              onChange={event => setComment(event.target.value)}
              minLength={10}
              maxLength={1500}
              rows={4}
              required
              placeholder="Share your experience with this product..."
              className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-6 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
            />

            <div className="mt-2 flex flex-wrap justify-between gap-2">
              <p className="text-xs text-slate-400">
                Minimum 10 characters · Maximum 1500 characters
              </p>

              <p className="text-xs tabular-nums text-slate-400">
                {comment.length}/1500
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || comment.trim().length < 10}
                className="rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save Changes'
                    : 'Submit Review'}
              </button>

              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setRating(myReview?.rating ?? 5);
                    setComment(myReview?.comment ?? '');
                  }}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {!accountChecked ? (
          <p className="mt-6 text-sm text-slate-500">
            Checking your account...
          </p>
        ) : !accountRole ? (
          <div className="mt-6 rounded-2xl bg-slate-50 p-5">
            <p className="text-sm text-slate-600">
              Sign in with a Buyer account and purchase this product to write
              a verified review.
            </p>

            <button
              type="button"
              onClick={() =>
                router.push(
                  `/login?callbackURL=${encodeURIComponent(`/products/${productId}`)}`,
                )
              }
              className="mt-3 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              Sign In to Review
            </button>
          </div>
        ) : accountRole !== 'buyer' ? (
          <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Product reviews can only be submitted by Buyer accounts.
          </p>
        ) : null}

        {/* Public review list */}
        <div className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">
              Customer Feedback
            </h3>

            <button
              type="button"
              onClick={() => setRefreshKey(current => current + 1)}
              disabled={loading}
              className="text-xs font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="mt-5 animate-pulse space-y-3">
              <div className="h-24 rounded-xl bg-slate-100" />
              <div className="h-24 rounded-xl bg-slate-100" />
            </div>
          ) : loadError ? (
            <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4">
              <p className="text-sm text-red-700">{loadError}</p>
            </div>
          ) : visibleReviews.length > 0 ? (
            <div className="mt-5 space-y-4">
              {visibleReviews.map(review => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-slate-200 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {review.buyerName || 'Verified Buyer'}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <RatingStars rating={review.rating} />

                        {review.verifiedPurchase && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                            Verified Purchase
                          </span>
                        )}
                      </div>
                    </div>

                    <time
                      dateTime={review.createdAt}
                      className="text-xs text-slate-400"
                    >
                      {formatDate(review.createdAt)}
                    </time>
                  </div>

                  <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl bg-slate-50 px-5 py-10 text-center">
              <p className="text-lg text-amber-500">☆☆☆☆☆</p>

              <p className="mt-2 text-sm font-bold text-slate-800">
                No published reviews yet
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Be the first verified customer to share your experience.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

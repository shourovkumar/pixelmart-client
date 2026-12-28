'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface HomepageReview {
  id: string;
  productId: string;
  productName: string;
  thumbnailUrl: string;
  buyerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: true;
  createdAt: string;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data?: {
    reviews: HomepageReview[];
    pagination: {
      total: number;
      currentPage: number;
      pageSize: number;
      totalPages: number;
    };
  };
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Recently';

  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function ReviewSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
      <div className="h-4 w-28 rounded bg-slate-200" />
      <div className="mt-4 h-4 w-3/4 rounded bg-slate-200" />
      <div className="mt-3 h-16 rounded bg-slate-100" />
      <div className="mt-5 h-10 rounded bg-slate-100" />
    </div>
  );
}

export default function HomeCustomerReviews() {
  const [reviews, setReviews] = useState<HomepageReview[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReviews() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/showcase/reviews?page=1&limit=6`,
          {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          },
        );

        const result = (await response.json()) as ApiResponse;

        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || 'Unable to load customer reviews.');
        }

        setReviews(result.data.reviews);
        setTotal(result.data.pagination.total);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;

        setError(
          error instanceof Error
            ? error.message
            : 'Unable to load customer reviews.',
        );
        setReviews([]);
        setTotal(0);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadReviews();

    return () => controller.abort();
  }, [retryKey]);

  return (
    <section
      id="customer-reviews"
      className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Community feedback
          </p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#101b32] sm:text-4xl">
            Experiences that matter.
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
            Honest feedback from customers who purchased and experienced
            digital products on PixelMart.
          </p>
        </div>

        <Link
          href="/products"
          className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-700 transition hover:text-teal-900"
        >
          Explore products <span>↗</span>
        </Link>
      </div>

      {loading ? (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading customer reviews">
          {Array.from({ length: 3 }, (_, index) => (
            <ReviewSkeleton key={index} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" className="mt-10 rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
          <h3 className="font-bold text-red-900">Unable to load reviews</h3>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setRetryKey(value => value + 1)}
            className="mt-5 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
          >
            Try Again
          </button>
        </div>
      ) : reviews.length > 0 ? (
        <>
          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map(review => (
              <article
                key={review.id}
                className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-lg tracking-wider text-amber-500" aria-label={`${review.rating} out of 5 stars`}>
                    {'★'.repeat(review.rating)}
                    <span className="text-slate-200">
                      {'★'.repeat(5 - review.rating)}
                    </span>
                  </p>

                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">
                    ✓ Verified Purchase
                  </span>
                </div>

                <p className="mt-5 flex-1 line-clamp-5 text-sm leading-7 text-slate-600">
                  “{review.comment}”
                </p>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-sm font-extrabold text-teal-800">
                      {review.buyerName.trim().charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#101b32]">
                        {review.buyerName}
                      </p>
                      <time
                        dateTime={review.createdAt}
                        className="mt-1 block text-[10px] text-slate-400"
                      >
                        {formatDate(review.createdAt)}
                      </time>
                    </div>
                  </div>

                  <Link
                    href={`/products/${review.productId}`}
                    className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 transition hover:bg-teal-50"
                  >
                    {review.thumbnailUrl ? (
                      <img
                        src={review.thumbnailUrl}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-lg text-slate-500">
                        ◇
                      </span>
                    )}

                    <span className="min-w-0 flex-1">
                      <span className="block text-[9px] font-bold uppercase tracking-wide text-slate-400">
                        Reviewed product
                      </span>
                      <span className="mt-1 block truncate text-xs font-bold text-slate-700">
                        {review.productName}
                      </span>
                    </span>
                    <span className="text-sm text-teal-700">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Showing {reviews.length} of {total} verified customer reviews
          </p>
        </>
      ) : (
        <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-2xl text-amber-500">
            ★
          </div>

          <h3 className="mt-5 text-lg font-bold text-[#101b32]">
            The first customer story is waiting to be shared.
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">
            Verified reviews from completed purchases will appear here.
            Explore the marketplace and discover your next digital asset.
          </p>

          <Link
            href="/products"
            className="mt-5 inline-flex rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Explore Marketplace ↗
          </Link>
        </div>
      )}
    </section>
  );
}

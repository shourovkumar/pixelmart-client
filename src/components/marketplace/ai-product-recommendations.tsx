'use client';

import Link from 'next/link';

import { useEffect, useRef, useState, type FormEvent } from 'react';

import { toast } from 'sonner';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000').replace(
  /\/$/,
  '',
);

const REQUEST_TIMEOUT_MS = 35_000;

interface RecommendedProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string;
  regularPrice: number;
  discountPrice: number | null;
  tags: string[];

  seller: {
    name: string;
  };

  totalSales: number;
  averageRating: number;
  reviewCount: number;

  recommendationReason: string;
}

interface RecommendationResult {
  source: 'ai' | 'fallback';
  query: string;
  message: string;
  recommendations: RecommendedProduct[];
}

interface RecommendationApiResponse {
  success: boolean;
  message: string;
  data?: RecommendationResult;
}

const EXAMPLE_PROMPTS = [
  'I need a modern portfolio website template.',
  'Find React dashboard UI kits for developers.',
  'I want creative graphics for social media.',
];

// Safely inspect unknown API response values.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

// Validate every product before rendering it.
function isRecommendedProduct(value: unknown): value is RecommendedProduct {
  if (!isRecord(value)) {
    return false;
  }

  if (!isRecord(value.seller)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    /^[a-f\d]{24}$/i.test(value.id) &&
    typeof value.name === 'string' &&
    typeof value.category === 'string' &&
    typeof value.shortDescription === 'string' &&
    typeof value.thumbnailUrl === 'string' &&
    isValidNumber(value.regularPrice) &&
    (value.discountPrice === null || isValidNumber(value.discountPrice)) &&
    Array.isArray(value.tags) &&
    value.tags.every((tag: unknown) => typeof tag === 'string') &&
    typeof value.seller.name === 'string' &&
    isValidNumber(value.totalSales) &&
    isValidNumber(value.averageRating) &&
    value.averageRating <= 5 &&
    isValidNumber(value.reviewCount) &&
    typeof value.recommendationReason === 'string'
  );
}

// Validate the complete recommendation response.
function parseRecommendationResponse(payload: unknown): RecommendationResult | null {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    return null;
  }

  const data = payload.data;

  if (
    payload.success !== true ||
    (data.source !== 'ai' && data.source !== 'fallback') ||
    typeof data.query !== 'string' ||
    typeof data.message !== 'string' ||
    !Array.isArray(data.recommendations)
  ) {
    return null;
  }

  const recommendations = data.recommendations.filter(isRecommendedProduct).slice(0, 4);

  return {
    source: data.source,
    query: data.query,
    message: data.message,
    recommendations,
  };
}

// Extract a useful error message from an API response.
function getApiErrorMessage(payload: unknown): string {
  if (isRecord(payload) && typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message;
  }

  return 'Unable to generate product recommendations.';
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function RecommendationCard({ product }: { product: RecommendedProduct }) {
  const currentPrice = product.discountPrice ?? product.regularPrice;

  return (
    <Link
      href={`/products/${product.id}`}
      aria-label={`View recommended product: ${product.name}`}
      className="group block h-full"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60">
        {/* Product Thumbnail */}
        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
          {product.thumbnailUrl ? (
            <img
              src={product.thumbnailUrl}
              alt={product.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-full items-center justify-center text-4xl text-slate-300"
              aria-hidden="true"
            >
              ◇
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700">
            {product.category}
          </span>

          <span className="absolute right-3 top-3 rounded-full bg-teal-500 px-3 py-1.5 text-[10px] font-bold text-[#101b32] shadow-sm">
            Recommended
          </span>
        </div>

        {/* Product Information */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-700">
              Digital Asset
            </span>

            <span className="text-xs text-slate-400">{product.totalSales} sales</span>
          </div>

          <h3 className="mt-3 min-h-12 text-lg font-bold leading-6 text-[#101b32] transition group-hover:text-teal-800">
            {product.name}
          </h3>

          <p className="mt-2 min-h-[4.5rem] line-clamp-3 text-sm leading-6 text-slate-500">
            {product.shortDescription}
          </p>

          {/* Recommendation Reason */}
          <div className="mt-4 rounded-xl border border-teal-100 bg-teal-50/70 p-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
              Why this product?
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-600">{product.recommendationReason}</p>
          </div>

          {/* Product Tags */}
          {product.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {product.tags.slice(0, 3).map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] text-slate-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Price and Seller */}
          <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-100 pt-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Price
              </p>

              <p className="mt-1 text-xl font-extrabold tracking-tight text-[#101b32]">
                {formatCurrency(currentPrice)}
              </p>

              {product.discountPrice !== null && (
                <p className="mt-1 text-xs text-slate-400 line-through">
                  {formatCurrency(product.regularPrice)}
                </p>
              )}
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold text-slate-700">
                {product.seller.name || 'PixelMart Creator'}
              </p>

              {product.reviewCount > 0 && (
                <p className="mt-1 text-xs font-bold text-amber-600">
                  ★ {product.averageRating.toFixed(1)}
                  <span className="ml-1 font-normal text-slate-400">({product.reviewCount})</span>
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 text-sm font-bold text-teal-700 transition group-hover:text-teal-900">
            Explore Product <span aria-hidden="true">↗</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default function AIProductRecommendations() {
  const [query, setQuery] = useState('');

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState('');

  const [result, setResult] = useState<RecommendationResult | null>(null);

  const requestControllerRef = useRef<AbortController | null>(null);

  // Cancel an active request when this component unmounts.
  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    };
  }, []);

  const queryIsValid = query.trim().length >= 3;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedQuery = query.trim();

    if (normalizedQuery.length < 3) {
      toast.warning('Please describe what you are looking for.');

      return;
    }

    // Cancel any previous request.
    requestControllerRef.current?.abort();

    const controller = new AbortController();

    requestControllerRef.current = controller;

    let requestTimedOut = false;

    const timeoutId = window.setTimeout(() => {
      requestTimedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch(`${API_BASE_URL}/api/recommendations`, {
        method: 'POST',

        credentials: 'include',

        cache: 'no-store',

        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },

        body: JSON.stringify({
          query: normalizedQuery,
        }),

        signal: controller.signal,
      });

      // Some server errors may return non-JSON responses.
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(payload) || `Request failed with status ${response.status}.`,
        );
      }

      const recommendationResult = parseRecommendationResponse(payload);

      if (!recommendationResult) {
        throw new Error(
          getApiErrorMessage(payload) || 'The server returned an invalid recommendation response.',
        );
      }

      // Do not update state after this request has been cancelled.
      if (requestControllerRef.current !== controller) {
        return;
      }

      setResult(recommendationResult);

      if (recommendationResult.source === 'ai') {
        toast.success('AI recommendations are ready.');
      } else {
        toast.warning('Showing database-based recommendations.', {
          description: recommendationResult.message,
        });
      }
    } catch (caughtError) {
      // Cancelled requests should not display an error.
      if (caughtError instanceof Error && caughtError.name === 'AbortError') {
        if (requestTimedOut && requestControllerRef.current === controller) {
          const message = 'The recommendation request took too long. Please try again.';

          setError(message);

          toast.error('Request timed out.', {
            description: message,
          });
        }

        return;
      }

      // Ignore errors from an outdated or cancelled request.
      if (requestControllerRef.current !== controller) {
        return;
      }

      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Something went wrong. Please try again.';

      setError(message);

      toast.error('Recommendation request failed.', {
        description: message,
      });
    } finally {
      window.clearTimeout(timeoutId);

      // Only the active request can update loading state.
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <section id="ai-recommendations" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[32px] border border-teal-100 bg-gradient-to-br from-[#effcf9] via-white to-blue-50 p-5 shadow-sm sm:p-8 lg:p-10">
          {/* Heading and Search */}
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-teal-800">
              <span aria-hidden="true">✳</span>
              AI-powered discovery
            </span>

            <h2 className="mt-5 text-3xl font-bold tracking-tight text-[#101b32] sm:text-4xl">
              Find the right digital product with AI.
            </h2>

            <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
              Describe your project, your goals or the resources you need. Our recommendation
              assistant will search available approved products in the PixelMart marketplace.
            </p>

            {/* Recommendation Search Form */}
            <form
              onSubmit={handleSubmit}
              className="mt-8 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60"
            >
              <label htmlFor="ai-product-query" className="sr-only">
                Describe the digital product you need
              </label>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="ai-product-query"
                  type="text"
                  name="query"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                  maxLength={200}
                  minLength={3}
                  placeholder="e.g. I need a modern portfolio website..."
                  autoComplete="off"
                  disabled={loading}
                  required
                  className="min-w-0 flex-1 rounded-xl px-4 py-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50"
                />

                <button
                  type="submit"
                  disabled={loading || !queryIsValid}
                  className="rounded-xl bg-[#101b32] px-7 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? 'Finding Products...' : 'Find Products ↗'}
                </button>
              </div>
            </form>

            {/* Example Prompts */}
            <div className="mt-5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Try an example
              </p>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {EXAMPLE_PROMPTS.map(prompt => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={loading}
                    onClick={() => setQuery(prompt)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-teal-300 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div
              role="status"
              aria-live="polite"
              className="mt-10 rounded-2xl border border-teal-100 bg-white p-8 text-center"
            >
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />

              <p className="mt-4 text-sm font-semibold text-[#101b32]">
                Finding products for your request...
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Checking approved marketplace products and generating recommendations.
              </p>
            </div>
          )}

          {/* Error State */}
          {error && !loading && (
            <div role="alert" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-bold text-red-800">Unable to generate recommendations</p>

              <p className="mt-2 text-sm leading-6 text-red-700">{error}</p>
            </div>
          )}

          {/* Recommendation Results */}
          {result && !loading && !error && (
            <div className="mt-10" aria-live="polite">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-xl font-bold text-[#101b32]">Your recommended products</h3>

                  <p className="mt-2 text-sm text-slate-500">Results for: “{result.query}”</p>
                </div>

                <span
                  className={`w-fit rounded-full px-3 py-2 text-xs font-bold ${
                    result.source === 'ai'
                      ? 'bg-teal-100 text-teal-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {result.source === 'ai' ? 'AI recommendations' : 'Database fallback'}
                </span>
              </div>

              <p
                role="status"
                className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-600"
              >
                {result.message}
              </p>

              {/* Empty Recommendations */}
              {result.recommendations.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                  <h4 className="font-bold text-[#101b32]">
                    No approved products are available yet.
                  </h4>

                  <p className="mt-2 text-sm text-slate-500">
                    Please explore the marketplace again later.
                  </p>

                  <Link
                    href="/products"
                    className="mt-5 inline-block rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
                  >
                    Explore Marketplace
                  </Link>
                </div>
              ) : (
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {result.recommendations.map(product => (
                    <RecommendationCard key={product.id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

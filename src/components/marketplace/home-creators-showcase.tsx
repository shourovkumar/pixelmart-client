'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface Creator {
  id: string;
  ownerName: string;
  image: string | null;
  storeName: string;
  description: string;
  approvedAt: string | null;
  productCount: number;
  totalSales: number;
  averageRating: number;
  reviewCount: number;
}

interface ApiResponse {
  success: boolean;
  message: string;
  data?: {
    creators: Creator[];
    pagination: {
      total: number;
      currentPage: number;
      pageSize: number;
      totalPages: number;
    };
  };
}

function CreatorSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-2xl bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-1/2 rounded bg-slate-100" />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <div className="h-3 rounded bg-slate-100" />
        <div className="h-3 w-4/5 rounded bg-slate-100" />
      </div>
      <div className="mt-6 h-10 rounded-xl bg-slate-100" />
    </div>
  );
}

export default function HomeCreatorsShowcase() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCreators() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/showcase/creators?page=1&limit=6`,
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
          throw new Error(result.message || 'Unable to load creators.');
        }

        setCreators(result.data.creators);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;

        setError(
          error instanceof Error
            ? error.message
            : 'Unable to load creator profiles.',
        );
        setCreators([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCreators();

    return () => controller.abort();
  }, [retryKey]);

  return (
    <section id="creators" className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Independent creators
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#101b32] sm:text-4xl">
              Meet the creators behind the work.
            </h2>

            <p className="mt-4 text-sm leading-7 text-slate-500 sm:text-base">
              Discover independent creators, explore their studios and find
              digital products made to bring your ideas to life.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-700 transition hover:text-teal-900"
          >
            Explore marketplace <span>↗</span>
          </Link>
        </div>

        {loading ? (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading creators">
            {Array.from({ length: 3 }, (_, index) => (
              <CreatorSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="mt-10 rounded-3xl border border-red-200 bg-red-50 px-6 py-10 text-center">
            <h3 className="font-bold text-red-900">Unable to load creators</h3>
            <p className="mt-2 text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => setRetryKey(value => value + 1)}
              className="mt-5 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              Try Again
            </button>
          </div>
        ) : creators.length > 0 ? (
          <>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {creators.map(creator => (
                <article
                  key={creator.id}
                  className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-teal-300 hover:shadow-xl hover:shadow-slate-200/60"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-100 to-blue-100 text-xl font-extrabold text-teal-800">
                      {creator.storeName.trim().charAt(0).toUpperCase()}

                      {creator.image && (
                        <img
                          src={creator.image}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={event => {
                            event.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                        Verified Creator
                      </p>
                      <h3 className="mt-1 truncate text-base font-extrabold text-[#101b32]">
                        {creator.storeName}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-5 min-h-[76px] line-clamp-3 text-sm leading-6 text-slate-500">
                    {creator.description}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4">
                    <div>
                      <p className="text-lg font-extrabold text-[#101b32]">
                        {creator.productCount}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">Products</p>
                    </div>

                    <div>
                      <p className="text-lg font-extrabold text-[#101b32]">
                        {creator.totalSales}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">Sales</p>
                    </div>

                    <div>
                      <p className="text-lg font-extrabold text-[#101b32]">
                        {creator.averageRating.toFixed(1)}
                        <span className="ml-1 text-amber-500">★</span>
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {creator.reviewCount} Reviews
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/products?sellerId=${encodeURIComponent(creator.id)}`}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-teal-800 transition group-hover:border-teal-500 group-hover:bg-teal-50"
                  >
                    Explore Creator Products <span>↗</span>
                  </Link>
                </article>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">
              Showing {creators.length} of {creators.length} featured creators
            </p>
          </>
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-2xl text-teal-700">
              ✳
            </div>
            <h3 className="mt-5 text-lg font-bold text-[#101b32]">
              New creators are on their way.
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">
              Approved creators with published products will be featured here.
              Start your own creator journey with PixelMart.
            </p>
            <Link
              href="/become-a-seller"
              className="mt-5 inline-flex rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              Become a Creator ↗
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

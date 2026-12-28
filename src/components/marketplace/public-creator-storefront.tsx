'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import PublicProductListing from './public-product-listing';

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

interface CreatorApiResponse {
  success: boolean;
  message: string;
  data?: {
    creator: Creator;
  };
}

function formatApprovedDate(value: string | null): string {
  if (!value) return 'PixelMart Creator';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'PixelMart Creator';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export default function PublicCreatorStorefront({
  creatorId,
}: {
  creatorId: string;
}) {
  const [creator, setCreator] = useState<Creator | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCreator() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          API_BASE_URL + '/api/showcase/creators/' +
            encodeURIComponent(creatorId),
          {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          },
        );

        const result = await response.json() as CreatorApiResponse;

        if (!response.ok || !result.success || !result.data?.creator) {
          throw new Error(result.message || 'Creator storefront not found.');
        }

        setCreator(result.data.creator);
      } catch (caughtError) {
        if (
          caughtError instanceof Error &&
          caughtError.name === 'AbortError'
        ) return;

        const message = caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load creator storefront.';

        setError(message);
        setCreator(null);

        toast.error('Creator storefront unavailable', {
          description: message,
        });
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCreator();
    return () => controller.abort();
  }, [creatorId, retryKey]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f8fafc] px-4 py-20">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-48 rounded-3xl bg-slate-200" />
          <div className="h-8 w-64 rounded bg-slate-200" />
          <div className="h-64 rounded-3xl bg-white" />
        </div>
      </main>
    );
  }

  if (error || !creator) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-bold text-[#101b32]">
            Creator storefront unavailable
          </h1>
          <p className="mt-3 text-sm leading-7 text-slate-500">
            {error || 'This creator is not currently available.'}
          </p>
          {error && (
            <button
              type="button"
              onClick={() => setRetryKey(value => value + 1)}
              className="mt-5 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white hover:bg-teal-800"
            >
              Try Again
            </button>
          )}
          <Link
            href="/#creators"
            className="mt-5 block text-sm font-semibold text-teal-700"
          >
            ← Explore creators
          </Link>
        </section>
      </main>
    );
  }

  const stats: Array<{ label: string; value: string | number }> = [
    { label: 'Approved Products', value: creator.productCount },
    { label: 'Total Sales', value: creator.totalSales },
    { label: 'Average Rating', value: creator.averageRating.toFixed(1) + ' ★' },
    { label: 'Customer Reviews', value: creator.reviewCount },
  ];

  return (
    <main className="min-h-screen bg-[#f8fafc]">
      <section className="relative overflow-hidden bg-[#101b32] px-4 py-12 text-white sm:px-6 sm:py-16 lg:px-8">
        <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-teal-400/10 blur-[90px]" />

        <div className="mx-auto max-w-7xl">
          <Link
            href="/#creators"
            className="text-sm font-semibold text-slate-300 hover:text-teal-300"
          >
            ← All creators
          </Link>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-teal-300 to-blue-300 text-4xl font-extrabold text-[#101b32]">
              {creator.storeName.trim().charAt(0).toUpperCase()}

              {creator.image && (
                <img
                  src={creator.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={event => {
                    event.currentTarget.style.display = 'none';
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
            </div>

            <div className="min-w-0">
              <span className="rounded-full border border-teal-300/20 bg-teal-300/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-teal-200">
                Approved Creator
              </span>

              <h1 className="mt-3 break-words text-3xl font-extrabold sm:text-5xl">
                {creator.storeName}
              </h1>

              <p className="mt-2 text-sm text-slate-300">
                Created by {creator.ownerName}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                On PixelMart since {formatApprovedDate(creator.approvedAt)}
              </p>
            </div>
          </div>

          <p className="mt-7 max-w-3xl whitespace-pre-line text-sm leading-7 text-slate-300 sm:text-base">
            {creator.description}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map(stat => (
              <div
                key={stat.label}
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
              >
                <p className="text-2xl font-extrabold">{stat.value}</p>
                <p className="mt-1 text-xs text-slate-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <PublicProductListing
          initialSearch=""
          initialCategory=""
          initialSellerId={creator.id}
        />
      </section>
    </main>
  );
}

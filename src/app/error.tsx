'use client';

import Link from 'next/link';
import { useEffect } from 'react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // Keep diagnostic details in the browser console, not in the UI.
    console.error('PixelMart route error:', error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9fc] px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-2xl font-black text-rose-600">
          !
        </span>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-rose-600">
          Something went wrong
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-[#101b32]">
          We could not load this page.
        </h1>

        <p className="mt-4 text-sm leading-7 text-slate-500">
          An unexpected error interrupted this page. You can try again or
          return to the PixelMart marketplace.
        </p>

        {error.digest ? (
          <p className="mt-4 text-xs text-slate-400">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Try Again
          </button>

          <Link
            href="/"
            className="rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-bold text-[#101b32] transition hover:border-teal-400 hover:bg-teal-50"
          >
            Return Home
          </Link>
        </div>
      </section>
    </main>
  );
}

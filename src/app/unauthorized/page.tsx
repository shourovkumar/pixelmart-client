import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Access Restricted',
  description: 'This page is not available for the current account.',
};

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9fc] px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-2xl font-black text-amber-700">
          403
        </span>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
          Access restricted
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-[#101b32]">
          You cannot access this page.
        </h1>

        <p className="mt-4 text-sm leading-7 text-slate-500">
          Your current account does not have permission to view this resource.
          Sign in with an authorized account or return to the marketplace.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/login"
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Sign In
          </Link>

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

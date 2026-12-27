import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9fc] px-4 py-16">
      <section className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="text-7xl font-black tracking-tight text-teal-600 sm:text-8xl">
          404
        </p>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          Page not found
        </p>

        <h1 className="mt-3 text-3xl font-extrabold text-[#101b32]">
          This page does not exist.
        </h1>

        <p className="mt-4 text-sm leading-7 text-slate-500">
          The page may have moved, the address may be incorrect, or the
          requested resource may no longer be available.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Back to Home
          </Link>

          <Link
            href="/products"
            className="rounded-xl border border-slate-200 px-6 py-3.5 text-sm font-bold text-[#101b32] transition hover:border-teal-400 hover:bg-teal-50"
          >
            Explore Products
          </Link>
        </div>
      </section>
    </main>
  );
}

import Link from 'next/link';
import type { ReactNode } from 'react';

const COPYRIGHT_YEAR = 2026;

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  footerText: string;
  footerLinkText: string;
  footerHref: string;
  children: ReactNode;
}

export default function AuthShell({
  eyebrow,
  title,
  description,
  footerText,
  footerLinkText,
  footerHref,
  children,
}: AuthShellProps) {
  return (
    <section className="flex flex-1 items-center justify-center bg-[#f4f6fa] px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto grid min-h-[620px] w-full max-w-6xl overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(15,23,42,0.10)] lg:min-h-[700px] lg:grid-cols-2">
        {/* Left Branding Panel */}
        <aside className="relative hidden overflow-hidden bg-[#101b32] p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="absolute -right-28 -top-24 h-96 w-96 rounded-full border border-white/10" />
          <div className="absolute -right-16 -top-12 h-72 w-72 rounded-full border border-white/10" />

          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400 text-xl font-black text-[#101b32]">
                P
              </span>

              <span className="text-2xl font-bold tracking-tight">
                PixelMart
              </span>
            </Link>
          </div>

          <div className="relative z-10 max-w-lg">
            <span className="inline-flex rounded-full border border-teal-300/30 bg-teal-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-300">
              Digital creativity marketplace
            </span>

            <h2 className="mt-8 text-4xl font-bold leading-[1.15] tracking-tight xl:text-5xl">
              Create more.
              <br />
              Discover better.
              <br />
              <span className="text-teal-300">Grow together.</span>
            </h2>

            <p className="mt-6 max-w-md text-base leading-8 text-slate-300">
              Discover premium digital assets, find inspiration, and build
              something extraordinary with PixelMart.
            </p>

            <div className="mt-10 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <span className="text-2xl">✦</span>
                <p className="mt-3 text-sm font-semibold">Quality Assets</p>
                <p className="mt-1 text-xs text-slate-400">
                  Creative resources for every project.
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <span className="text-2xl">↗</span>
                <p className="mt-3 text-sm font-semibold">Creator Growth</p>
                <p className="mt-1 text-xs text-slate-400">
                  A platform for independent creators.
                </p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-slate-400">
            © {COPYRIGHT_YEAR} PixelMart. All rights reserved.
          </p>
        </aside>

        {/* Form Panel */}
        <div className="flex items-center justify-center px-5 py-10 sm:px-12 lg:px-14">
          <div className="w-full max-w-md">
            <Link
              href="/"
              className="mb-10 inline-flex items-center gap-2 text-lg font-bold text-[#101b32] lg:hidden"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-400 text-lg font-black">
                P
              </span>
              PixelMart
            </Link>

            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-600">
                {eyebrow}
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {title}
              </h1>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                {description}
              </p>
            </div>

            {children}

            <div className="mt-8 border-t border-slate-100 pt-6 text-center">
              <p className="text-sm text-slate-500">
                {footerText}{' '}
                <Link
                  href={footerHref}
                  className="font-semibold text-teal-700 transition hover:text-teal-900"
                >
                  {footerLinkText}
                </Link>
              </p>

              <div className="mt-5 flex justify-center gap-5 text-xs text-slate-400">
                <Link href="/privacy-policy" className="hover:text-teal-700">
                  Privacy
                </Link>
                <Link href="/terms" className="hover:text-teal-700">
                  Terms
                </Link>
                <Link href="/" className="hover:text-teal-700">
                  Home
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

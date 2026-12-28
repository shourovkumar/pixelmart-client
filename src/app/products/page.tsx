import Link from 'next/link';
import { Suspense } from 'react';

import PublicProductListing from '../../components/marketplace/public-product-listing';

interface ProductsSearchParams {
  search?: string | string[];
  category?: string | string[];
  sellerId?: string | string[];
}

interface ProductsPageProps {
  searchParams: Promise<ProductsSearchParams>;
}

const CATEGORY_LINKS = [
  {
    label: 'Website Templates',
    value: 'Website Templates',
  },
  {
    label: 'UI Kits',
    value: 'UI Kits',
  },
  {
    label: 'Source Code',
    value: 'Source Code',
  },
  {
    label: 'Graphics & Illustrations',
    value: 'Graphics & Illustrations',
  },
  {
    label: 'E-books',
    value: 'E-books',
  },
  {
    label: 'Presentation Templates',
    value: 'Presentation Templates',
  },
];

const CATEGORY_ALIASES: Record<string, string> = {
  'website-templates': 'Website Templates',

  'ui-kits': 'UI Kits',
  'ui-kits-components': 'UI Kits',

  'source-code': 'Source Code',

  graphics: 'Graphics & Illustrations',
  'graphics-illustrations': 'Graphics & Illustrations',

  ebooks: 'E-books',
  'e-books-guides': 'E-books',

  presentations: 'Presentation Templates',
  'presentation-templates': 'Presentation Templates',
};

function getSingleValue(
  value: string | string[] | undefined,
): string {
  const selected = Array.isArray(value) ? value[0] : value;

  return selected?.trim() ?? '';
}

function normalizeCategory(value: string): string {
  if (!value) {
    return '';
  }

  const matchingCategory = CATEGORY_LINKS.find(
    (category) =>
      category.value.toLowerCase() === value.toLowerCase(),
  );

  if (matchingCategory) {
    return matchingCategory.value;
  }

  return CATEGORY_ALIASES[value.toLowerCase()] ?? '';
}

/**
 * This component reads searchParams.
 * It must remain inside the Suspense boundary below.
 */
async function ProductsContent({
  searchParams,
}: ProductsPageProps) {
  const params = await searchParams;

  const initialSearch = getSingleValue(params.search);

  const initialCategory = normalizeCategory(
    getSingleValue(params.category),
  );

  const initialSellerId = getSingleValue(params.sellerId);

  return (
    <>
      {/* Marketplace Categories */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-lg font-bold text-[#101b32]">
            Browse by category
          </h2>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {CATEGORY_LINKS.map((category) => (
              <Link
                key={category.value}
                href={`/products?category=${encodeURIComponent(category.value)}`}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  initialCategory === category.value
                    ? 'border-teal-500 bg-teal-50 text-teal-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800'
                }`}
              >
                {category.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic Product Listing */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <PublicProductListing
          initialSearch={initialSearch}
          initialCategory={initialCategory}
          initialSellerId={initialSellerId}
        />
      </section>
    </>
  );
}

/**
 * Static fallback while searchParams are being resolved.
 */
function ProductsContentFallback() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-lg font-bold text-[#101b32]">
            Browse by category
          </h2>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {CATEGORY_LINKS.map((category) => (
              <div
                key={category.value}
                className="h-9 w-28 animate-pulse rounded-full bg-slate-200"
              />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500" />

            <p className="mt-4 text-sm font-medium text-slate-500">
              Loading marketplace...
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export default function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  return (
    <main className="min-h-screen bg-[#f8fafc]">
      {/* Marketplace Hero */}
      <section className="relative overflow-hidden bg-[#101b32] px-4 py-16 text-white sm:py-20">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-teal-400/10 blur-[90px]" />

        <div className="pointer-events-none absolute -bottom-40 -left-20 h-80 w-80 rounded-full bg-blue-500/10 blur-[80px]" />

        <div className="relative mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2">
            <span className="h-2 w-2 rounded-full bg-teal-400" />

            <span className="text-xs font-semibold tracking-wide text-teal-200">
              Explore the marketplace
            </span>
          </div>

          <h1 className="mt-6 max-w-3xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Discover digital
            <br />
            <span className="text-teal-300">
              products & resources.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Explore website templates, UI kits, source code, graphics
            and creative resources from independent digital creators.
            Find the right assets for your next great idea.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <span className="text-xs font-semibold text-slate-400">
              Browse:
            </span>

            {[
              'Website Templates',
              'UI Kits',
              'Graphics',
              'Source Code',
            ].map((item) => (
              <Link
                key={item}
                href={`/products?search=${encodeURIComponent(item)}`}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-slate-300 transition hover:border-teal-300/50 hover:text-teal-200"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic Marketplace Content */}
      <Suspense fallback={<ProductsContentFallback />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>

      {/* Become a Seller CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#101b32] p-7 sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
              For independent creators
            </p>

            <h2 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
              Have something creative to share?
            </h2>

            <p className="mt-3 text-sm leading-7 text-slate-300">
              Join PixelMart, submit your digital products and
              grow your creative business.
            </p>
          </div>

          <Link
            href="/#become-a-creator"
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-teal-400 px-6 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
          >
            Become a Seller ↗
          </Link>
        </div>
      </section>
    </main>
  );
}

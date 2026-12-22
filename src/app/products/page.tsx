import Link from 'next/link';

const categoryLinks = [
  'Website Templates',
  'UI Kits & Components',
  'Source Code',
  'Graphics & Illustrations',
  'E-books & Guides',
  'Presentation Templates',
];

export default function ProductsPage() {
  return (
    <div className="min-h-[70vh] bg-[#f8fafc]">
      <section className="bg-[#101b32] px-4 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            Explore the marketplace
          </p>

          <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            Discover digital products.
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Find creative resources, developer tools and digital assets for your next project.
          </p>

          <form
            action="/products"
            method="GET"
            className="mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl bg-white p-2 sm:flex-row"
          >
            <input
              type="search"
              name="search"
              placeholder="Search by product name, creator or tags..."
              aria-label="Search products"
              className="min-w-0 flex-1 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />

            <button
              type="submit"
              className="rounded-xl bg-teal-500 px-7 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-xl font-bold text-[#101b32]">Browse categories</h2>

          <div className="mt-5 flex flex-wrap gap-3">
            {categoryLinks.map(category => (
              <span
                key={category}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600"
              >
                {category}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-12 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
            ⌕
          </div>

          <h2 className="mt-6 text-xl font-bold text-[#101b32]">
            The marketplace catalog is being prepared.
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-500">
            Product listings will appear here after the marketplace API, product approval and
            database integration are completed.
          </p>

          <Link
            href="/"
            className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Back to Home
          </Link>
        </div>
      </section>
    </div>
  );
}

import Link from 'next/link';

const values = [
  {
    number: '01',
    title: 'Discovery made easier',
    description:
      'Explore digital resources in one marketplace, with product details that help you understand what you are choosing.',
  },
  {
    number: '02',
    title: 'Built for creators',
    description:
      'Independent creators can apply to become sellers, submit digital products and manage their own listings.',
  },
  {
    number: '03',
    title: 'A more transparent marketplace',
    description:
      'Product information, seller details, order status and payment verification help make the buying journey clearer.',
  },
];

const steps = [
  {
    number: '01',
    title: 'Discover',
    description:
      'Browse digital products, explore categories and use search to find resources for your next project.',
  },
  {
    number: '02',
    title: 'Create or purchase',
    description:
      'Buyers can build a cart and continue through checkout. Creators can apply to publish their own products.',
  },
  {
    number: '03',
    title: 'Review and grow',
    description:
      'Submitted products are reviewed before publication, helping maintain a more useful marketplace.',
  },
];

export default function AboutPage() {
  return (
    <main className="bg-[#f7f9fc] text-[#101b32]">
      <section className="relative overflow-hidden bg-[#101b32]">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-28 h-96 w-96 rounded-full bg-teal-400/10 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-28 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-300">
            About PixelMart
          </p>

          <h1 className="mt-6 max-w-4xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Great ideas deserve
            <span className="text-teal-300"> great digital resources.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            PixelMart is a digital product marketplace designed to connect
            people searching for creative resources with independent creators
            who make them.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/products"
              className="rounded-xl bg-teal-400 px-6 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
            >
              Explore Products
            </Link>

            <Link
              href="/become-a-seller"
              className="rounded-xl border border-white/20 px-6 py-3.5 text-sm font-bold text-white transition hover:border-teal-300 hover:bg-white/5"
            >
              Become a Seller
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Our purpose
          </p>

          <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
            A marketplace for digital creativity.
          </h2>

          <p className="mt-6 text-base leading-8 text-slate-600">
            From website templates and UI kits to graphics and other
            downloadable resources, PixelMart brings digital products into
            one organized discovery experience. Buyers can compare product
            information, while creators get a place to submit and manage
            their work.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {values.map((item) => (
            <article
              key={item.number}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-sm font-extrabold text-teal-800">
                {item.number}
              </span>

              <h3 className="mt-6 text-lg font-bold">{item.title}</h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              How PixelMart works
            </p>

            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              From discovery to delivery.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number} className="border-l-2 border-teal-400 pl-6">
                <p className="text-sm font-extrabold text-teal-700">
                  STEP {step.number}
                </p>

                <h3 className="mt-3 text-xl font-bold">{step.title}</h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#101b32] px-7 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Ready to find your next resource?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-slate-300">
            Explore digital products or join the creator community and share
            your work with the marketplace.
          </p>

          <Link
            href="/products"
            className="mt-8 inline-flex rounded-xl bg-teal-400 px-7 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-300"
          >
            Start Exploring
          </Link>
        </div>
      </section>
    </main>
  );
}

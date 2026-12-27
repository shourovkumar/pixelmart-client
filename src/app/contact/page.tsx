import Link from 'next/link';

import ContactForm from '../../components/marketing/contact-form';

export default function ContactPage() {
  const supportEmail = (
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? ''
  ).trim();

  return (
    <main className="min-h-[70vh] bg-[#f7f9fc] text-[#101b32]">
      <section className="bg-[#101b32]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-teal-300">
            Contact PixelMart
          </p>

          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight text-white sm:text-5xl">
            We are here to help you move forward.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300">
            Have a question about a product, order, payment or seller
            application? Choose the relevant support path or prepare a message
            for the PixelMart team.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Support paths
          </p>

          <h2 className="mt-3 text-2xl font-extrabold">
            Find the right place.
          </h2>

          <div className="mt-7 space-y-4">
            <Link
              href="/login?callbackURL=%2Fdashboard%2Fbuyer%2Forders"
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-300 hover:shadow-md"
            >
              <h3 className="font-bold">Orders and purchases</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Sign in to review your order history and purchase details.
              </p>
              <span className="mt-4 inline-block text-sm font-bold text-teal-800">
                View my orders →
              </span>
            </Link>

            <Link
              href="/become-a-seller"
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-300 hover:shadow-md"
            >
              <h3 className="font-bold">Seller applications</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Learn how to apply and check the seller onboarding process.
              </p>
              <span className="mt-4 inline-block text-sm font-bold text-teal-800">
                Become a seller →
              </span>
            </Link>

            <Link
              href="/products"
              className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-teal-300 hover:shadow-md"
            >
              <h3 className="font-bold">Product discovery</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Browse the marketplace and review product information.
              </p>
              <span className="mt-4 inline-block text-sm font-bold text-teal-800">
                Explore products →
              </span>
            </Link>
          </div>

          {supportEmail ? (
            <div className="mt-7 rounded-2xl bg-teal-50 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                Support email
              </p>
              <a
                href={`mailto:${supportEmail}`}
                className="mt-2 inline-block break-all text-sm font-semibold text-[#101b32] underline decoration-teal-500 underline-offset-4"
              >
                {supportEmail}
              </a>
            </div>
          ) : null}
        </div>

        <ContactForm supportEmail={supportEmail} />
      </section>
    </main>
  );
}

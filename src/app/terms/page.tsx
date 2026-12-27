import Link from 'next/link';

const sections = [
  {
    title: '1. Using PixelMart',
    paragraphs: [
      'PixelMart is a digital product marketplace where buyers discover downloadable resources and approved sellers publish products.',
      'By using the platform, you agree to use it lawfully, provide accurate account information and respect the rights of other users.',
    ],
  },
  {
    title: '2. Accounts and roles',
    paragraphs: [
      'New registrations receive the Buyer role. Seller access is granted only after the seller application process has been approved. Administrative access is reserved for authorized platform administrators.',
      'You are responsible for protecting your sign-in credentials and for activity carried out through your account. Do not attempt to bypass role restrictions or access another user’s information.',
    ],
  },
  {
    title: '3. Seller responsibilities',
    paragraphs: [
      'Sellers must have the rights and permissions needed to publish each product. Product descriptions, previews, file information and pricing must be accurate.',
      'Submitted products may be reviewed, approved, rejected, archived or removed under marketplace moderation rules. A product submission does not guarantee publication.',
      'Sellers must not upload unlawful, infringing, deceptive, malicious or otherwise prohibited material.',
    ],
  },
  {
    title: '4. Products and licenses',
    paragraphs: [
      'A digital product is supplied subject to the license or usage terms stated by its seller or on the product listing. Purchasing a product does not automatically transfer ownership of its copyright or intellectual property.',
      'Buyers must use purchased materials within the applicable license and must not redistribute, resell or share files unless the relevant license expressly permits it.',
    ],
  },
  {
    title: '5. Orders and payments',
    paragraphs: [
      'Prices and applicable discounts are displayed during the shopping and checkout process. An order is treated as paid only after the configured payment gateway has been verified by the platform.',
      'PixelMart currently calculates a platform commission of 10% on successful product sales. Seller earnings are calculated from verified paid orders; this calculation does not itself promise an automated bank payout or payout schedule.',
      'Payment providers may apply their own terms and processes. During development or testing, a payment gateway may operate in sandbox mode. A browser redirect or an unverified transaction message alone does not establish successful payment.',
    ],
  },
  {
    title: '6. Refunds and payment disputes',
    paragraphs: [
      'Payment problems, duplicate transactions and refund requests may require gateway verification and administrative review. A request or review status does not mean a refund has already been completed.',
      'Any refund decision remains subject to applicable law, the relevant payment provider process and the policy presented for the specific transaction.',
    ],
  },
  {
    title: '7. Platform protection and enforcement',
    paragraphs: [
      'PixelMart may investigate suspicious activity, restrict accounts, moderate listings or remove content that violates these terms or creates a risk to users or the platform.',
      'Users must not interfere with platform security, attempt unauthorized access, distribute malicious files or misuse marketplace services.',
    ],
  },
  {
    title: '8. Availability and changes',
    paragraphs: [
      'Features may be updated, suspended or discontinued as the marketplace evolves. We aim to keep the service useful but do not guarantee uninterrupted availability or error-free operation.',
      'These terms may be updated from time to time. Continued use of PixelMart after an update means you accept the revised terms to the extent permitted by applicable law.',
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#101b32]">
      <section className="bg-[#101b32]">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            Legal
          </p>

          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl">
            Terms &amp; Conditions
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
            The basic rules for using PixelMart as a buyer, seller or
            marketplace visitor.
          </p>

          <p className="mt-5 text-xs text-slate-400">
            Last updated: December 27, 2026
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-teal-100 bg-teal-50 p-6">
          <p className="text-sm leading-7 text-teal-950">
            Please read these terms before using the marketplace. They explain
            account responsibilities, seller submissions, digital product
            licenses, orders and payment verification.
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-extrabold">
                {section.title}
              </h2>

              <div className="mt-4 space-y-4">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-8 text-slate-600"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 border-t border-slate-200 pt-8">
          <p className="text-sm leading-7 text-slate-600">
            Need help understanding these terms? Visit the{' '}
            <Link
              href="/contact"
              className="font-bold text-teal-800 underline underline-offset-4"
            >
              Contact page
            </Link>
            .
          </p>
        </div>
      </article>
    </main>
  );
}

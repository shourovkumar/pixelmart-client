import Link from 'next/link';

const sections = [
  {
    title: '1. Information we handle',
    paragraphs: [
      'When you create an account, PixelMart may process your name, email address, profile information and authentication-related records.',
      'When you apply to become a seller, we process the store name, store description and contact information you submit.',
      'When you browse, purchase or sell products, we process product listings, order details, payment status, transaction references and related marketplace activity.',
      'If you contact the team, the information included in your support message may also be processed.',
    ],
  },
  {
    title: '2. How information is used',
    paragraphs: [
      'Information is used to operate accounts, provide role-based marketplace features, display product listings, manage seller applications, create and manage orders, verify payment status and provide authorized digital downloads.',
      'We may also use relevant records to protect the marketplace, investigate suspicious activity, resolve support requests and maintain required business records.',
    ],
  },
  {
    title: '3. Payments and service providers',
    paragraphs: [
      'PixelMart uses third-party infrastructure to operate the service, including database, file-storage, authentication and payment-processing providers. These providers process information as needed to provide their services.',
      'Payment transactions are initiated and verified through the configured payment gateway. PixelMart may retain transaction references and payment statuses needed for order processing, reconciliation and support.',
      'Payment providers have their own privacy terms. Review the relevant provider information before completing a payment.',
    ],
  },
  {
    title: '4. Digital product files',
    paragraphs: [
      'Seller-uploaded digital product files are stored in private storage. Access is intended to be provided only through authorized marketplace workflows, such as an eligible completed purchase.',
      'Do not share private download links or account credentials with other people.',
    ],
  },
  {
    title: '5. Storage, security and retention',
    paragraphs: [
      'PixelMart uses technical and organizational safeguards intended to protect account and marketplace information. No internet-based service can guarantee absolute security.',
      'Information may be retained for as long as reasonably necessary to operate the marketplace, maintain transaction records, resolve disputes, enforce platform terms or meet applicable obligations.',
    ],
  },
  {
    title: '6. Your choices and requests',
    paragraphs: [
      'Please keep your account information accurate and protect your sign-in credentials. For a privacy-related question or request, use the Contact page so the team can identify the relevant account or record.',
      'Some information may need to be retained where required for security, payment reconciliation, dispute handling or legal obligations.',
    ],
  },
  {
    title: '7. Changes to this policy',
    paragraphs: [
      'This policy may be updated as PixelMart features, providers or legal requirements change. The updated version will be published on this page with a revised date.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fc] text-[#101b32]">
      <section className="bg-[#101b32]">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            Legal
          </p>

          <h1 className="mt-4 text-4xl font-extrabold text-white sm:text-5xl">
            Privacy Policy
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300">
            How PixelMart handles account, marketplace, order and support
            information.
          </p>

          <p className="mt-5 text-xs text-slate-400">
            Last updated: December 27, 2026
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-teal-100 bg-teal-50 p-6">
          <p className="text-sm leading-7 text-teal-950">
            This policy explains the information used to operate PixelMart,
            a digital product marketplace. It should be read together with
            the Terms &amp; Conditions.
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
            Questions about this policy? Visit the{' '}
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

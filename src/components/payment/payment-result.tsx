import Link from 'next/link';

export type PaymentResultKind =
  | 'success'
  | 'failed'
  | 'cancelled';

interface PaymentResultProps {
  result: PaymentResultKind;
}

const resultContent: Record<
  PaymentResultKind,
  {
    eyebrow: string;
    title: string;
    description: string;
    icon: string;
    iconClass: string;
    notice: string;
  }
> = {
  success: {
    eyebrow: 'Gateway response received',
    title: 'Your payment response is received.',
    description:
      'The payment gateway has returned you to PixelMart. This redirect alone does not prove that the transaction was successful. Our server verifies payments separately.',
    icon: '✓',
    iconClass: 'bg-amber-50 text-amber-700',
    notice:
      'Check your Order History for the verified payment status before taking another payment action.',
  },
  failed: {
    eyebrow: 'Payment not confirmed',
    title: 'The gateway returned a failure response.',
    description:
      'The payment gateway could not confirm a successful payment through this callback. Your order status remains subject to server-side verification.',
    icon: '!',
    iconClass: 'bg-rose-50 text-rose-700',
    notice:
      'Check your Order History before trying again. If the payment status says Review Required, do not retry until the review is resolved.',
  },
  cancelled: {
    eyebrow: 'Checkout cancelled',
    title: 'You left the payment process.',
    description:
      'The hosted checkout was cancelled or exited before completion. This browser redirect does not change the server-verified payment status of your order.',
    icon: '×',
    iconClass: 'bg-slate-100 text-slate-600',
    notice:
      'Visit your Order History to see the latest status before deciding whether to start another payment session.',
  },
};

export default function PaymentResult({ result }: PaymentResultProps) {
  const content = resultContent[result];

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9fc] px-4 py-16">
      <section className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm sm:p-12">
        <span
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl font-black ${content.iconClass}`}
          aria-hidden="true"
        >
          {content.icon}
        </span>

        <p className="mt-7 text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          {content.eyebrow}
        </p>

        <h1 className="mt-4 text-3xl font-extrabold leading-tight text-[#101b32] sm:text-4xl">
          {content.title}
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-sm leading-8 text-slate-600">
          {content.description}
        </p>

        <div
          role="status"
          className="mt-8 rounded-2xl border border-teal-200 bg-teal-50 p-5 text-left"
        >
          <p className="text-xs font-extrabold uppercase tracking-wider text-teal-900">
            Important
          </p>

          <p className="mt-2 text-sm leading-7 text-teal-950">
            {content.notice}
          </p>
        </div>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard/buyer/orders"
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            View My Orders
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

import Link from 'next/link';

const dashboardCards = [
  {
    title: 'My Downloads',
    description: 'Access your purchased digital products and downloads.',
    icon: '↓',
    available: false,
  },
  {
    title: 'My Reviews',
    description: 'Manage your reviews and feedback for purchased products.',
    icon: '☆',
    available: false,
  },
];

export default function BuyerDashboardOverview() {
  return (
    <section>
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">
          Your Workspace
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Manage your purchases and digital marketplace activities.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {/* Active My Purchases Card */}
        <Link
          href="/dashboard/buyer/orders"
          className="group rounded-2xl border border-teal-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-400 hover:shadow-lg"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-2xl font-bold text-teal-700 transition group-hover:bg-teal-100">
            ◇
          </div>

          <h3 className="mt-5 font-bold text-slate-900">
            My Purchases
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            View your order history, purchased products and payment statuses.
          </p>

          <p className="mt-5 text-xs font-bold uppercase tracking-wider text-teal-700">
            View My Orders →
          </p>
        </Link>

        {/* Upcoming Buyer Features */}
        {dashboardCards.map((card) => (
          <article
            key={card.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-2xl text-teal-700">
              {card.icon}
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              {card.title}
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {card.description}
            </p>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Coming soon
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

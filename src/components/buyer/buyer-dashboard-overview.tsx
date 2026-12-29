import Link from 'next/link';

import BuyerReviewsManagement from './buyer-reviews-management';
import BuyerDashboardAnalytics from './buyer-dashboard-analytics';

export default function BuyerDashboardOverview() {
  return (
    <section className="space-y-10">
      <BuyerDashboardAnalytics />

      <div>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Your Workspace
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage your purchases, digital downloads and product reviews.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {/* My Purchases */}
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

          {/* My Downloads */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-2xl text-teal-700">
              ↓
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              My Downloads
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Access your purchased digital products and available downloads
              from completed orders.
            </p>

            <Link
              href="/dashboard/buyer/orders"
              className="mt-5 inline-flex text-xs font-bold uppercase tracking-wider text-teal-700 transition hover:text-teal-900"
            >
              View Purchases →
            </Link>
          </div>

          {/* My Reviews */}
          <a
            href="#my-reviews"
            className="group rounded-2xl border border-teal-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-teal-400 hover:shadow-lg"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-2xl text-amber-600 transition group-hover:bg-amber-100">
              ☆
            </div>

            <h3 className="mt-5 font-bold text-slate-900">
              My Reviews
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              View, edit and delete your product reviews and customer feedback.
            </p>

            <p className="mt-5 text-xs font-bold uppercase tracking-wider text-teal-700">
              Manage Reviews →
            </p>
          </a>
        </div>
      </div>

      {/* Buyer Review Management */}
      <BuyerReviewsManagement />
    </section>
  );
}

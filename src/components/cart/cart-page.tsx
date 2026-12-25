'use client';

import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { useCart } from './cart-provider';
import CheckoutButton from './checkout-button';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function CartLoadingState() {
  return (
    <main className="min-h-[70vh] bg-[#f8fafc] px-4 py-14">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-9 w-48 rounded-lg bg-slate-200" />

        <div className="mt-3 h-4 w-72 max-w-full rounded bg-slate-200" />

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_350px]">
          <div className="space-y-4">
            <div className="h-36 rounded-2xl bg-slate-200" />
            <div className="h-36 rounded-2xl bg-slate-200" />
          </div>

          <div className="h-72 rounded-2xl bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

function LoginRequiredState() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-4 py-14">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl text-teal-700">
          ♡
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#101b32]">
          Your Shopping Cart
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          Please sign in to your Buyer account to view and manage
          your shopping cart.
        </p>

        <Link
          href="/login?callbackURL=%2Fcart"
          className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Sign In to Continue
        </Link>

        <Link
          href="/products"
          className="mt-4 block text-sm font-semibold text-teal-700 hover:text-teal-900"
        >
          Explore Marketplace
        </Link>
      </div>
    </main>
  );
}

function BuyerOnlyState() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-4 py-14">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-[#101b32]">
          Buyer Account Required
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          Shopping Cart is currently available only to Buyer accounts.
        </p>

        <Link
          href="/"
          className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}

export default function CartPage() {
  const {
    accountRole,
    accountChecked,
    cart,
    cartLoading,
    refreshCart,
    removeItem,
  } = useCart();

  const [removingId, setRemovingId] = useState<string | null>(null);

  async function handleRemove(productId: string) {
    try {
      setRemovingId(productId);

      await removeItem(productId);

      toast.success('Product removed from your cart.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to remove this product.',
      );
    } finally {
      setRemovingId(null);
    }
  }

  async function handleRefresh() {
    try {
      await refreshCart();
      toast.success('Shopping cart refreshed.');
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to refresh your cart.',
      );
    }
  }

  if (!accountChecked || cartLoading) {
    return <CartLoadingState />;
  }

  if (!accountRole) {
    return <LoginRequiredState />;
  }

  if (accountRole !== 'buyer') {
    return <BuyerOnlyState />;
  }

  if (!cart) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-4 py-14">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#101b32]">
            Unable to Load Cart
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Your account was verified, but your shopping cart could
            not be retrieved.
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className="mt-7 rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Try Again
          </button>
        </div>
      </main>
    );
  }

  const hasItems =
    cart.items.length > 0 || cart.unavailableItems.length > 0;

  return (
    <main className="min-h-[70vh] bg-[#f8fafc] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Your Selection
            </p>

            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101b32] sm:text-4xl">
              Shopping Cart
            </h1>

            <p className="mt-3 text-sm text-slate-500">
              Review your digital products before checkout.
            </p>
          </div>

          <Link
            href="/products"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50"
          >
            Continue Shopping →
          </Link>
        </div>

        {!hasItems ? (
          <div className="mt-10 rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-teal-50 text-4xl text-teal-700">
              ♡
            </div>

            <h2 className="mt-6 text-2xl font-bold text-[#101b32]">
              Your Cart Is Empty
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
              Discover useful templates, creative assets and digital
              resources from the PixelMart marketplace.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800"
            >
              Explore Marketplace
            </Link>
          </div>
        ) : (
          <div className="mt-9 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
            {/* Cart Items */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#101b32]">
                  Cart Items
                </h2>

                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  {cart.summary.totalItems} total
                </span>
              </div>

              {cart.items.map((item) => (
                <article
                  key={item.productId}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      href={`/products/${item.productId}`}
                      className="block aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-44"
                    >
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition duration-300 hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-3xl text-slate-300">
                          ◇
                        </div>
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-800">
                            {item.category}
                          </span>

                          <span className="text-[10px] font-semibold uppercase text-slate-400">
                            {item.fileType}
                          </span>
                        </div>

                        <Link
                          href={`/products/${item.productId}`}
                          className="mt-3 block text-base font-bold leading-snug text-[#101b32] transition hover:text-teal-700 sm:text-lg"
                        >
                          {item.name}
                        </Link>

                        <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-500">
                          {item.shortDescription}
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                          Seller: {item.seller.name}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <div>
                          <span className="text-lg font-extrabold text-[#101b32]">
                            {formatCurrency(item.unitPrice)}
                          </span>

                          {item.discountPrice !== null &&
                            item.discountPrice < item.regularPrice && (
                              <span className="ml-2 text-xs text-slate-400 line-through">
                                {formatCurrency(item.regularPrice)}
                              </span>
                            )}

                          {item.savings > 0 && (
                            <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                              You save {formatCurrency(item.savings)}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleRemove(item.productId)}
                          disabled={removingId === item.productId}
                          className="rounded-lg px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {removingId === item.productId
                            ? 'Removing...'
                            : 'Remove'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}

              {/* Unavailable Products */}
              {cart.unavailableItems.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                  <h3 className="font-bold text-amber-900">
                    Unavailable Products
                  </h3>

                  <p className="mt-2 text-xs leading-6 text-amber-800">
                    Some products are no longer approved for sale.
                    Remove them from your cart before checkout.
                  </p>

                  <div className="mt-4 space-y-3">
                    {cart.unavailableItems.map((item) => (
                      <div
                        key={item.productId}
                        className="flex flex-wrap items-center justify-between gap-3 border-t border-amber-200 pt-3"
                      >
                        <p className="text-xs font-medium text-amber-900">
                          {item.message}
                        </p>

                        <button
                          type="button"
                          onClick={() => void handleRemove(item.productId)}
                          disabled={removingId === item.productId}
                          className="text-xs font-bold text-rose-700 hover:text-rose-900 disabled:opacity-50"
                        >
                          {removingId === item.productId
                            ? 'Removing...'
                            : 'Remove'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Order Summary */}
            <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
                Order Overview
              </p>

              <h2 className="mt-2 text-xl font-extrabold text-[#101b32]">
                Order Summary
              </h2>

              <div className="mt-6 space-y-4 border-b border-slate-100 pb-6">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">
                    Available Products
                  </span>

                  <span className="font-semibold text-slate-800">
                    {cart.summary.availableItems}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">
                    Subtotal
                  </span>

                  <span className="font-semibold text-slate-800">
                    {formatCurrency(cart.summary.subtotal)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-500">
                    Total Savings
                  </span>

                  <span className="font-semibold text-emerald-700">
                    -{formatCurrency(cart.summary.totalSavings)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 py-5">
                <span className="font-bold text-[#101b32]">
                  Estimated Total
                </span>

                <span className="text-2xl font-extrabold text-[#101b32]">
                  {formatCurrency(cart.summary.subtotal)}
                </span>
              </div>

              <CheckoutButton
                disabled={
                  cart.items.length === 0 ||
                  cart.unavailableItems.length > 0 ||
                  Boolean(removingId)
                }
                hasUnavailableItems={
                  cart.unavailableItems.length > 0
                }
/>

              <p className="mt-4 text-center text-[11px] leading-6 text-slate-400">
                Prices are verified by the PixelMart server.
                Checkout creates a pending Order. Payment processing
                will be available in a later phase.
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

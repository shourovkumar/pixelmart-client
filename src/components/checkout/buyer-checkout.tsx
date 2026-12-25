'use client';

import Link from 'next/link';

import {
  useRef,
  useState,
  type FormEvent,
} from 'react';

import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import {
  useCart,
  type CartData,
} from '../cart/cart-provider';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const CHECKOUT_STORAGE_PREFIX =
  'pixelmart:checkout:idempotency:';

interface BillingDetails {
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: string;
}

interface CreateOrderResponse {
  success?: boolean;
  message?: string;
  data?: {
    created?: boolean;
    order?: {
      id: string;
      orderNumber: string;
    };
  };
}

interface PaymentSessionResponse {
  success?: boolean;
  message?: string;
  data?: {
    payment?: {
      attemptId?: string;
      transactionId?: string;
      gatewayPageUrl?: string;
      amount?: number;
      currency?: string;
      reused?: boolean;
    };
  };
}

interface PendingOrder {
  id: string;
  orderNumber: string;
}

const INITIAL_BILLING_DETAILS: BillingDetails = {
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  postalCode: '',
  country: 'Bangladesh',
};

const inputClassName =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101b32] outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-60';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function getCheckoutStorageKey(cart: CartData): string {
  const productFingerprint = cart.items
    .map((item) => item.productId)
    .sort()
    .join(':');

  return `${CHECKOUT_STORAGE_PREFIX}${productFingerprint}`;
}

function getOrCreateIdempotencyKey(
  storageKey: string,
): string {
  const existingKey = sessionStorage.getItem(storageKey);

  if (existingKey) {
    return existingKey;
  }

  const newKey = crypto.randomUUID();

  sessionStorage.setItem(storageKey, newKey);

  return newKey;
}

function CheckoutLoadingState() {
  return (
    <main className="min-h-[75vh] bg-[#f8fafc] px-4 py-14">
      <div className="mx-auto max-w-7xl animate-pulse space-y-8">
        <div className="h-5 w-40 rounded bg-slate-200" />

        <div className="h-12 w-72 max-w-full rounded bg-slate-200" />

        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="h-[580px] rounded-3xl bg-slate-200" />

          <div className="h-96 rounded-3xl bg-slate-200" />
        </div>
      </div>
    </main>
  );
}

function CheckoutStepIndicator() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold sm:text-sm">
      <span className="flex items-center gap-2 text-slate-400">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100">
          ✓
        </span>
        Cart
      </span>

      <span className="h-px w-8 bg-slate-200" />

      <span className="flex items-center gap-2 text-teal-700">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100">
          2
        </span>
        Checkout
      </span>

      <span className="h-px w-8 bg-slate-200" />

      <span className="flex items-center gap-2 text-slate-400">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100">
          3
        </span>
        Payment
      </span>
    </div>
  );
}

export default function BuyerCheckout() {
  const router = useRouter();

  const {
    accountRole,
    accountChecked,
    cart,
    cartLoading,
  } = useCart();

  const [billingDetails, setBillingDetails] =
    useState<BillingDetails>(INITIAL_BILLING_DETAILS);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pendingOrder, setPendingOrder] =
    useState<PendingOrder | null>(null);

  const requestInProgressRef = useRef(false);

  function updateBillingField(
    field: keyof BillingDetails,
    value: string,
  ) {
    setBillingDetails((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleCheckout(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      requestInProgressRef.current ||
      !cart ||
      cart.items.length === 0
    ) {
      return;
    }

    if (cart.unavailableItems.length > 0) {
      toast.error(
        'Please remove unavailable products before checkout.',
      );

      return;
    }

    requestInProgressRef.current = true;
    setIsSubmitting(true);

    try {
      const storageKey = getCheckoutStorageKey(cart);

      let order = pendingOrder;

      // Step 1: Create or retrieve the pending Order.
      // Prices and Products are always verified by the Backend.
      if (!order) {
        const idempotencyKey =
          getOrCreateIdempotencyKey(storageKey);

        const orderResponse = await fetch(
          `${API_BASE_URL}/api/orders`,
          {
            method: 'POST',

            credentials: 'include',

            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },

            body: JSON.stringify({
              idempotencyKey,
            }),
          },
        );

        const orderPayload = (await orderResponse
          .json()
          .catch(() => null)) as CreateOrderResponse | null;

        if (orderResponse.status === 401) {
          toast.error('Please sign in to continue checkout.');

          router.replace(
            '/login?callbackURL=%2Fcheckout',
          );

          return;
        }

        if (
          !orderResponse.ok ||
          !orderPayload?.success ||
          !orderPayload.data?.order?.id ||
          !orderPayload.data.order.orderNumber
        ) {
          throw new Error(
            orderPayload?.message ||
              'Unable to create your Order. Please try again.',
          );
        }

        order = {
          id: orderPayload.data.order.id,
          orderNumber: orderPayload.data.order.orderNumber,
        };

        // Preserve this Order during a payment retry
        // if the browser remains on this page.
        setPendingOrder(order);
      }

      // Step 2: Create or reuse the Payment Session.
      const paymentResponse = await fetch(
        `${API_BASE_URL}/api/payments/session`,
        {
          method: 'POST',

          credentials: 'include',

          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },

          body: JSON.stringify({
            orderId: order.id,

            billingDetails: {
              phone: billingDetails.phone.trim(),

              addressLine1:
                billingDetails.addressLine1.trim(),

              addressLine2:
                billingDetails.addressLine2.trim() || null,

              city: billingDetails.city.trim(),

              postalCode: billingDetails.postalCode.trim(),

              country: billingDetails.country.trim(),
            },
          }),
        },
      );

      const paymentPayload = (await paymentResponse
        .json()
        .catch(() => null)) as PaymentSessionResponse | null;

      if (paymentResponse.status === 401) {
        toast.error('Please sign in to continue payment.');

        router.replace(
          '/login?callbackURL=%2Fcheckout',
        );

        return;
      }

      const gatewayPageUrl =
        paymentPayload?.data?.payment?.gatewayPageUrl;

      if (
        !paymentResponse.ok ||
        !paymentPayload?.success ||
        typeof gatewayPageUrl !== 'string'
      ) {
        throw new Error(
          paymentPayload?.message ||
            'Unable to prepare your Payment Session.',
        );
      }

      // Accept only the official SSLCOMMERZ HTTPS hosts.
      const gatewayUrl = new URL(gatewayPageUrl);

      const allowedGatewayHosts = [
        'sandbox.sslcommerz.com',
        'securepay.sslcommerz.com',
      ];

      if (
        gatewayUrl.protocol !== 'https:' ||
        !allowedGatewayHosts.includes(gatewayUrl.hostname)
      ) {
        throw new Error(
          'The Payment Gateway returned an untrusted URL.',
        );
      }

      // The Session is ready. The Order remains available
      // in My Orders if payment is cancelled or fails.
      sessionStorage.removeItem(storageKey);

      toast.success(
        'Your secure Payment Session is ready.',
      );

      // Redirect to the hosted SSLCOMMERZ payment page.
      window.location.assign(gatewayUrl.toString());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Checkout failed. Please try again.',
      );

      // Keep the idempotency key so an uncertain Order
      // creation request can be safely retried.
    } finally {
      requestInProgressRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (!accountChecked || cartLoading) {
    return <CheckoutLoadingState />;
  }

  if (!accountRole) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold text-[#101b32]">
            Sign In Required
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Please sign in to your PixelMart Buyer account
            before continuing checkout.
          </p>

          <Link
            href="/login?callbackURL=%2Fcheckout"
            className="mt-6 inline-flex rounded-xl bg-[#101b32] px-6 py-3 font-bold text-white transition hover:bg-teal-800"
          >
            Sign In to Continue
          </Link>
        </div>
      </main>
    );
  }

  if (accountRole !== 'buyer') {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-bold text-[#101b32]">
            Buyer Account Required
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Checkout is available only to Buyer accounts.
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex rounded-xl bg-[#101b32] px-6 py-3 font-bold text-white"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  if (!cart) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-xl font-bold text-[#101b32]">
            Unable to Load Checkout
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Your shopping cart could not be loaded.
          </p>

          <Link
            href="/cart"
            className="mt-6 inline-flex rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white"
          >
            Return to Cart
          </Link>
        </div>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f8fafc] px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="text-2xl font-bold text-[#101b32]">
            Your Cart Is Empty
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Add digital products to your cart before starting checkout.
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex rounded-xl bg-[#101b32] px-6 py-3 font-bold text-white"
          >
            Explore Products
          </Link>
        </div>
      </main>
    );
  }

  const hasUnavailableItems =
    cart.unavailableItems.length > 0;

  return (
    <main className="min-h-[75vh] bg-[#f8fafc] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page Heading */}
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <Link
              href="/cart"
              className="text-sm font-semibold text-teal-700 transition hover:text-teal-900"
            >
              ← Back to Shopping Cart
            </Link>

            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
              Secure Checkout
            </p>

            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101b32] sm:text-4xl">
              Complete Your Purchase
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
              Review your digital products and provide billing
              information before continuing to secure payment.
            </p>
          </div>

          <CheckoutStepIndicator />
        </div>

        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
          {/* Billing Details */}
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-6 py-6 sm:px-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
                Step 1 of 2
              </p>

              <h2 className="mt-2 text-xl font-extrabold text-[#101b32]">
                Billing Information
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Enter your billing details for payment processing.
              </p>
            </div>

            <form
              onSubmit={(event) => void handleCheckout(event)}
              className="space-y-6 p-6 sm:p-8"
            >
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[#101b32]">
                  Phone Number *
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    required
                    minLength={6}
                    maxLength={20}
                    value={billingDetails.phone}
                    onChange={(event) =>
                      updateBillingField('phone', event.target.value)
                    }
                    placeholder="+8801XXXXXXXXX"
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>

                <label className="block text-sm font-semibold text-[#101b32]">
                  Country *
                  <input
                    type="text"
                    name="country"
                    autoComplete="country-name"
                    required
                    minLength={2}
                    maxLength={56}
                    value={billingDetails.country}
                    onChange={(event) =>
                      updateBillingField('country', event.target.value)
                    }
                    placeholder="Bangladesh"
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold text-[#101b32]">
                Address Line 1 *
                <input
                  type="text"
                  name="addressLine1"
                  autoComplete="address-line1"
                  required
                  minLength={3}
                  maxLength={100}
                  value={billingDetails.addressLine1}
                  onChange={(event) =>
                    updateBillingField(
                      'addressLine1',
                      event.target.value,
                    )
                  }
                  placeholder="House, Road, Area"
                  className={inputClassName}
                  disabled={isSubmitting}
                />
              </label>

              <label className="block text-sm font-semibold text-[#101b32]">
                Address Line 2

                <span className="ml-2 font-normal text-slate-400">
                  (Optional)
                </span>

                <input
                  type="text"
                  name="addressLine2"
                  autoComplete="address-line2"
                  maxLength={100}
                  value={billingDetails.addressLine2}
                  onChange={(event) =>
                    updateBillingField(
                      'addressLine2',
                      event.target.value,
                    )
                  }
                  placeholder="Apartment, floor, landmark"
                  className={inputClassName}
                  disabled={isSubmitting}
                />
              </label>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[#101b32]">
                  City *
                  <input
                    type="text"
                    name="city"
                    autoComplete="address-level2"
                    required
                    minLength={2}
                    maxLength={50}
                    value={billingDetails.city}
                    onChange={(event) =>
                      updateBillingField('city', event.target.value)
                    }
                    placeholder="Dhaka"
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>

                <label className="block text-sm font-semibold text-[#101b32]">
                  Postal Code *
                  <input
                    type="text"
                    name="postalCode"
                    autoComplete="postal-code"
                    required
                    minLength={2}
                    maxLength={20}
                    value={billingDetails.postalCode}
                    onChange={(event) =>
                      updateBillingField(
                        'postalCode',
                        event.target.value,
                      )
                    }
                    placeholder="1200"
                    className={inputClassName}
                    disabled={isSubmitting}
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-teal-100 bg-teal-50 p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700">
                    <span aria-hidden="true">✓</span>
                  </span>

                  <div>
                    <p className="text-sm font-bold text-teal-900">
                      Digital Product Checkout
                    </p>

                    <p className="mt-1 text-xs leading-6 text-teal-800">
                      No physical shipping is required. Your billing
                      details are used for payment processing.
                    </p>
                  </div>
                </div>
              </div>

              {hasUnavailableItems && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-sm font-bold text-amber-900">
                    Unavailable Products
                  </p>

                  <p className="mt-2 text-xs leading-6 text-amber-800">
                    Remove unavailable products from your cart
                    before continuing.
                  </p>

                  <Link
                    href="/cart"
                    className="mt-3 inline-block text-xs font-bold text-amber-900 underline"
                  >
                    Review Shopping Cart
                  </Link>
                </div>
              )}

              {pendingOrder && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm font-bold text-blue-900">
                    Your Order Is Saved
                  </p>

                  <p className="mt-2 text-xs leading-6 text-blue-800">
                    Order {pendingOrder.orderNumber} has been prepared.
                    You can retry payment without creating a duplicate
                    Order.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  hasUnavailableItems
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#101b32] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && (
                  <span
                    aria-hidden="true"
                    className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                  />
                )}

                {isSubmitting
                  ? 'Preparing Secure Payment...'
                  : 'Continue to Payment →'}
              </button>

              <p className="text-center text-[11px] leading-6 text-slate-400">
                By continuing, your Order will be created and
                you will be redirected to the secure SSLCOMMERZ
                payment page.
              </p>
            </form>
          </section>

          {/* Order Summary */}
          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-28">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">
              Your Selection
            </p>

            <h2 className="mt-2 text-xl font-extrabold text-[#101b32]">
              Order Summary
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {cart.summary.availableItems} available product
              {cart.summary.availableItems === 1 ? '' : 's'}
            </p>

            <div className="mt-6 space-y-5">
              {cart.items.map((item) => (
                <article
                  key={item.productId}
                  className="flex gap-3"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xl text-slate-300">
                        ◇
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-sm font-bold text-[#101b32]">
                      {item.name}
                    </h3>

                    <p className="mt-1 text-[11px] text-slate-400">
                      Seller: {item.seller.name}
                    </p>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-500">
                        {item.fileType}
                      </span>

                      <span className="text-sm font-extrabold text-[#101b32]">
                        {formatCurrency(item.unitPrice)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  Subtotal
                </span>

                <span className="font-semibold text-[#101b32]">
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

              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <span className="font-bold text-[#101b32]">
                  Total
                </span>

                <span className="text-2xl font-extrabold text-[#101b32]">
                  {formatCurrency(cart.summary.subtotal)}
                </span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-[#101b32]">
                Secure Payment
              </p>

              <p className="mt-2 text-[11px] leading-6 text-slate-500">
                Card and Mobile Banking information will be entered
                only on the official SSLCOMMERZ hosted payment page.
              </p>
            </div>

            <Link
              href="/cart"
              className="mt-5 block text-center text-xs font-semibold text-teal-700 hover:text-teal-900"
            >
              Edit Shopping Cart
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}

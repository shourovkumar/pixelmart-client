'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import { useParams, useRouter } from 'next/navigation';

import { toast } from 'sonner';

import type { BuyerOrder } from './order-types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface OrderResponse {
  success?: boolean;
  message?: string;
  data?: {
    order?: BuyerOrder;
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

interface BillingForm {
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postalCode: string;
  country: string;
}

const INITIAL_BILLING_DETAILS: BillingForm = {
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  postalCode: '',
  country: 'Bangladesh',
};

const inputClassName =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101b32] outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:opacity-60';

function formatCurrency(
  value: number,
  currency: string,
): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(value);
}

export default function BuyerPaymentForm() {
  const params = useParams<{ orderId: string }>();

  const router = useRouter();

  const orderId = params.orderId;

  const [order, setOrder] = useState<BuyerOrder | null>(null);

  const [isLoadingOrder, setIsLoadingOrder] = useState(true);

  const [orderError, setOrderError] = useState('');

  const [retryKey, setRetryKey] = useState(0);

  const [billingDetails, setBillingDetails] =
    useState<BillingForm>(INITIAL_BILLING_DETAILS);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestInProgressRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrder() {
      setIsLoadingOrder(true);
      setOrderError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId)}`,
          {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: {
              Accept: 'application/json',
            },
            signal: controller.signal,
          },
        );

        const payload = (await response
          .json()
          .catch(() => null)) as OrderResponse | null;

        if (response.status === 401) {
          router.replace(
            `/login?callbackURL=${encodeURIComponent(
              `/dashboard/buyer/orders/${orderId}`,
            )}`,
          );
          return;
        }

        if (
          !response.ok ||
          !payload?.success ||
          !payload.data?.order
        ) {
          throw new Error(
            payload?.message || 'Unable to load the Order.',
          );
        }

        setOrder(payload.data.order);
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        setOrderError(
          error instanceof Error
            ? error.message
            : 'Unable to retrieve this Order.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingOrder(false);
        }
      }
    }

    if (orderId) {
      void loadOrder();
    }

    return () => {
      controller.abort();
    };
  }, [orderId, retryKey, router]);

  function updateBillingField(
    field: keyof BillingForm,
    value: string,
  ) {
    setBillingDetails((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (requestInProgressRef.current || !order) {
      return;
    }

    if (
      order.orderStatus !== 'pending_payment' ||
      order.paymentStatus !== 'pending'
    ) {
      toast.error('This Order is not awaiting payment.');
      return;
    }

    requestInProgressRef.current = true;
    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/payments/session`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            orderId,
            billingDetails: {
              phone: billingDetails.phone.trim(),
              addressLine1: billingDetails.addressLine1.trim(),
              addressLine2:
                billingDetails.addressLine2.trim() || null,
              city: billingDetails.city.trim(),
              postalCode: billingDetails.postalCode.trim(),
              country: billingDetails.country.trim(),
            },
          }),
        },
      );

      const payload = (await response
        .json()
        .catch(() => null)) as PaymentSessionResponse | null;

      if (response.status === 401) {
        toast.error('Please sign in to continue payment.');

        router.replace(
          `/login?callbackURL=${encodeURIComponent(
            `/dashboard/buyer/orders/${orderId}`,
          )}`,
        );

        return;
      }

      const gatewayPageUrl =
        payload?.data?.payment?.gatewayPageUrl;

      if (
        !response.ok ||
        !payload?.success ||
        typeof gatewayPageUrl !== 'string'
      ) {
        throw new Error(
          payload?.message || 'Unable to start the Payment Session.',
        );
      }

      const parsedUrl = new URL(gatewayPageUrl);

      if (parsedUrl.protocol !== 'https:') {
        throw new Error(
          'The Payment Gateway returned an insecure URL.',
        );
      }

      toast.success(
        payload.data?.payment?.reused
          ? 'Your existing Payment Session is ready.'
          : 'Payment Session created successfully.',
      );

      // Redirect the Buyer to the hosted SSLCOMMERZ page.
      window.location.assign(parsedUrl.toString());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to start payment. Please try again.',
      );
    } finally {
      requestInProgressRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (isLoadingOrder) {
    return (
      <section className="mx-auto mt-8 max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-48 rounded bg-slate-200" />
          <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
          <div className="h-32 rounded-xl bg-slate-100" />
        </div>
      </section>
    );
  }

  if (orderError) {
    return (
      <section className="mx-auto mt-8 max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#101b32]">
          Unable to Load Payment Information
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          {orderError}
        </p>

        <button
          type="button"
          onClick={() => setRetryKey((current) => current + 1)}
          className="mt-5 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Try Again
        </button>
      </section>
    );
  }

  if (
    !order ||
    order.orderStatus !== 'pending_payment' ||
    order.paymentStatus !== 'pending'
  ) {
    return null;
  }

  return (
    <section className="mx-auto mt-8 max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="bg-[#101b32] px-6 py-7 text-white sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">
          Secure Checkout
        </p>

        <h2 className="mt-2 text-2xl font-extrabold">
          Billing Details
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-300">
          Enter your billing information before continuing to
          SSLCOMMERZ Secure Payment.
        </p>
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_300px]">
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="space-y-5"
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
                updateBillingField('addressLine1', event.target.value)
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
                updateBillingField('addressLine2', event.target.value)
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
                  updateBillingField('postalCode', event.target.value)
                }
                placeholder="1200"
                className={inputClassName}
                disabled={isSubmitting}
              />
            </label>
          </div>

          <div className="rounded-xl border border-teal-100 bg-teal-50 p-4">
            <p className="text-xs leading-6 text-teal-900">
              PixelMart sells digital products. No physical delivery
              address or shipping fee is required. These details are
              collected for payment processing.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#101b32] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? 'Preparing Secure Payment...'
              : 'Continue to Secure Payment →'}
          </button>
        </form>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-teal-700">
            Order Summary
          </p>

          <h3 className="mt-2 break-all text-base font-extrabold text-[#101b32]">
            {order.orderNumber}
          </h3>

          <div className="mt-5 space-y-3 border-b border-slate-200 pb-5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Products
              </span>

              <span className="font-semibold text-[#101b32]">
                {order.itemCount}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Subtotal
              </span>

              <span className="font-semibold text-[#101b32]">
                {formatCurrency(order.subtotal, order.currency)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-5">
            <span className="font-bold text-[#101b32]">
              Total
            </span>

            <span className="text-xl font-extrabold text-[#101b32]">
              {formatCurrency(order.total, order.currency)}
            </span>
          </div>

          <p className="mt-5 text-[11px] leading-6 text-slate-500">
            Your payment will be processed through the hosted
            SSLCOMMERZ Sandbox Gateway. This project is currently
            in testing mode.
          </p>
        </aside>
      </div>
    </section>
  );
}

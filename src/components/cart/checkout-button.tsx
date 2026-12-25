'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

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

interface CheckoutButtonProps {
  disabled: boolean;
  hasUnavailableItems: boolean;
}

export default function CheckoutButton({
  disabled,
  hasUnavailableItems,
}: CheckoutButtonProps) {
  const router = useRouter();

  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Preserve the same key when a request fails and the Buyer retries.
  const idempotencyKeyRef = useRef<string | null>(null);

  // Prevent multiple requests while checkout is in progress.
  const requestInProgressRef = useRef(false);

  async function handleCheckout() {
    if (disabled || requestInProgressRef.current) {
      return;
    }

    requestInProgressRef.current = true;
    setIsCheckingOut(true);

    try {
      const idempotencyKey =
        idempotencyKeyRef.current ?? crypto.randomUUID();

      idempotencyKeyRef.current = idempotencyKey;

      const response = await fetch(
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

      const payload = (await response
        .json()
        .catch(() => null)) as CreateOrderResponse | null;

      if (response.status === 401) {
        toast.error('Please sign in to continue checkout.');

        router.replace('/login?callbackURL=%2Fcart');

        return;
      }

      if (
        !response.ok ||
        !payload?.success ||
        !payload.data?.order?.id
      ) {
        throw new Error(
          payload?.message || 'Unable to create your Order.',
        );
      }

      const order = payload.data.order;

      // The server has confirmed that an Order exists.
      // Clear the key only after receiving a successful response.
      idempotencyKeyRef.current = null;

      if (payload.data.created) {
        toast.success('Your Order was created successfully.');
      } else {
        toast.info('Your existing pending Order was retrieved.');
      }

      router.push(
        `/dashboard/buyer/orders/${encodeURIComponent(order.id)}`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Checkout failed. Please try again.',
      );

      // Keep the same Idempotency Key for a safe retry.
    } finally {
      requestInProgressRef.current = false;
      setIsCheckingOut(false);
    }
  }

  let buttonLabel = 'Proceed to Checkout →';

  if (isCheckingOut) {
    buttonLabel = 'Creating Order...';
  } else if (hasUnavailableItems) {
    buttonLabel = 'Remove Unavailable Products';
  } else if (disabled) {
    buttonLabel = 'Add Products to Continue';
  }

  return (
    <button
      type="button"
      onClick={() => void handleCheckout()}
      disabled={disabled || isCheckingOut}
      className="w-full rounded-xl bg-[#101b32] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isCheckingOut && (
        <span
          aria-hidden="true"
          className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white align-middle"
        />
      )}

      {buttonLabel}
    </button>
  );
}

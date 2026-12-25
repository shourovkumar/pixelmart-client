'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface CheckoutButtonProps {
  disabled: boolean;
  hasUnavailableItems: boolean;
}

export default function CheckoutButton({
  disabled,
  hasUnavailableItems,
}: CheckoutButtonProps) {
  const router = useRouter();

  const [isNavigating, setIsNavigating] = useState(false);

  function handleCheckout() {
    if (disabled || isNavigating) {
      return;
    }

    setIsNavigating(true);

    router.push('/checkout');
  }

  let buttonLabel = 'Proceed to Checkout →';

  if (isNavigating) {
    buttonLabel = 'Opening Checkout...';
  } else if (hasUnavailableItems) {
    buttonLabel = 'Remove Unavailable Products';
  } else if (disabled) {
    buttonLabel = 'Add Products to Continue';
  }

  return (
    <button
      type="button"
      onClick={handleCheckout}
      disabled={disabled || isNavigating}
      className="w-full rounded-xl bg-[#101b32] px-5 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isNavigating && (
        <span
          aria-hidden="true"
          className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white align-middle"
        />
      )}

      {buttonLabel}
    </button>
  );
}

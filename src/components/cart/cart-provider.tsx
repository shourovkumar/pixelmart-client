'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

export type UserRole = 'admin' | 'seller' | 'buyer';

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  shortDescription: string;
  thumbnailUrl: string;
  fileType: string;
  regularPrice: number;
  discountPrice: number | null;
  unitPrice: number;
  savings: number;
  seller: {
    name: string;
  };
  addedAt: string;
}

export interface UnavailableCartItem {
  productId: string;
  addedAt: string;
  message: string;
}

export interface CartData {
  items: CartItem[];
  unavailableItems: UnavailableCartItem[];
  summary: {
    totalItems: number;
    availableItems: number;
    unavailableItems: number;
    subtotal: number;
    totalSavings: number;
  };
}

interface ApiResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

interface CartContextValue {
  accountRole: UserRole | null;
  accountChecked: boolean;
  cart: CartData | null;
  cartLoading: boolean;
  itemCount: number;
  refreshCart: () => Promise<CartData>;
  addItem: (productId: string) => Promise<boolean>;
  removeItem: (productId: string) => Promise<void>;
}

interface CartProviderProps {
  children: ReactNode;
}

export class CartRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'CartRequestError';
  }
}

const CartContext = createContext<CartContextValue | null>(null);

function isUserRole(value: unknown): value is UserRole {
  return (
    value === 'admin' ||
    value === 'seller' ||
    value === 'buyer'
  );
}

export function CartProvider({
  children,
}: CartProviderProps) {
  const [accountRole, setAccountRole] = useState<UserRole | null>(null);

  const [accountChecked, setAccountChecked] = useState(false);

  const [cart, setCart] = useState<CartData | null>(null);

  const [cartLoading, setCartLoading] = useState(false);

  // Retrieve the latest Cart from the authenticated backend session.
  const refreshCart = useCallback(async (): Promise<CartData> => {
    setCartLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/cart`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      });

      const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<{
          cart: CartData;
        }> | null;

      if (
        !response.ok ||
        !payload?.success ||
        !payload.data?.cart
      ) {
        throw new CartRequestError(
          response.status,
          payload?.message || 'Unable to load your shopping cart.',
        );
      }

      setCart(payload.data.cart);

      return payload.data.cart;
    } finally {
      setCartLoading(false);
    }
  }, []);

  // Verify the logged-in user's role before requesting Buyer Cart data.
  const refreshAccount = useCallback(async () => {
    setAccountChecked(false);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/users/me`,
        {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<{
          user?: {
            role?: string;
          };
        }> | null;

      const role = payload?.data?.user?.role;

      if (
        !response.ok ||
        !payload?.success ||
        !isUserRole(role)
      ) {
        setAccountRole(null);
        setCart(null);
        return;
      }

      setAccountRole(role);

      if (role === 'buyer') {
        try {
          await refreshCart();
        } catch {
          // Keep the verified Buyer role even if Cart loading fails.
          setCart(null);
        }
      } else {
        setCart(null);
      }
    } catch {
      setAccountRole(null);
      setCart(null);
    } finally {
      setAccountChecked(true);
    }
  }, [refreshCart]);

  useEffect(() => {
    void refreshAccount();

    function handleAuthChanged() {
      void refreshAccount();
    }

    window.addEventListener(
      'pixelmart:auth-changed',
      handleAuthChanged,
    );

    return () => {
      window.removeEventListener(
        'pixelmart:auth-changed',
        handleAuthChanged,
      );
    };
  }, [refreshAccount]);

  // Add an item. The backend determines all prices.
  // Returns true for a newly added Product and false for a duplicate.
  const addItem = useCallback(
    async (productId: string): Promise<boolean> => {
      const response = await fetch(
        `${API_BASE_URL}/api/cart/items`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ productId }),
        },
      );

      const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<{
          added: boolean;
          cart: CartData;
        }> | null;

      if (
        !response.ok ||
        !payload?.success ||
        !payload.data?.cart
      ) {
        throw new CartRequestError(
          response.status,
          payload?.message || 'Unable to add this product to your cart.',
        );
      }

      setCart(payload.data.cart);

      return payload.data.added;
    },
    [],
  );

  // Remove an item from the authenticated Buyer's Cart.
  const removeItem = useCallback(
    async (productId: string): Promise<void> => {
      const response = await fetch(
        `${API_BASE_URL}/api/cart/items/${encodeURIComponent(productId)}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const payload = (await response
        .json()
        .catch(() => null)) as ApiResponse<{
          cart: CartData;
        }> | null;

      if (
        !response.ok ||
        !payload?.success ||
        !payload.data?.cart
      ) {
        throw new CartRequestError(
          response.status,
          payload?.message || 'Unable to remove this product.',
        );
      }

      setCart(payload.data.cart);
    },
    [],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      accountRole,
      accountChecked,
      cart,
      cartLoading,
      itemCount: cart?.summary.totalItems ?? 0,
      refreshCart,
      addItem,
      removeItem,
    }),
    [
      accountRole,
      accountChecked,
      cart,
      cartLoading,
      refreshCart,
      addItem,
      removeItem,
    ],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      'useCart must be used inside a CartProvider.',
    );
  }

  return context;
}

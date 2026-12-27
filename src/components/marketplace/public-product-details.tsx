'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useCart } from '../cart/cart-provider';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface PublicProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  previewImages: string[];
  fileType: string;
  fileSize: number;
  regularPrice: number;
  discountPrice: number | null;
  tags: string[];
  seller: {
    name: string;
  };
  totalSales: number;
  averageRating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ProductDetailsResponse {
  success: boolean;
  message: string;
  data?: {
    product: PublicProduct;
  };
}

type PageStatus = 'loading' | 'success' | 'not-found' | 'error';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return 'Unavailable';
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Recently updated';
  }

  return new Intl.DateTimeFormat('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function LoadingState() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-4 py-16">
      <div className="mx-auto max-w-7xl">
        <div className="animate-pulse">
          <div className="h-4 w-36 rounded bg-slate-200" />

          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div className="aspect-[16/11] rounded-3xl bg-slate-200" />

            <div className="space-y-5">
              <div className="h-5 w-32 rounded bg-slate-200" />
              <div className="h-10 w-4/5 rounded bg-slate-200" />
              <div className="h-20 rounded bg-slate-200" />
              <div className="h-28 rounded bg-slate-200" />
              <div className="h-16 rounded bg-slate-200" />
              <div className="h-12 rounded bg-slate-200" />
            </div>
          </div>
        </div>

        <p className="mt-8 text-center text-sm font-medium text-slate-500">
          Loading product details...
        </p>
      </div>
    </main>
  );
}

function NotFoundState() {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-3xl text-amber-600">
          ?
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#101b32]">
          Product Not Found
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          This product is unavailable, may have been archived, or does not
          exist in the public marketplace.
        </p>

        <Link
          href="/products"
          className="mt-7 inline-flex rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Explore Marketplace ↗
        </Link>
      </div>
    </main>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-[#f8fafc] px-4 py-16">
      <div
        role="alert"
        className="w-full max-w-lg rounded-3xl border border-red-200 bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-3xl text-red-600">
          !
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#101b32]">
          Unable to Load Product
        </h1>

        <p className="mt-3 text-sm leading-7 text-slate-500">
          {message}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
          >
            Try Again
          </button>

          <Link
            href="/products"
            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Marketplace
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PublicProductDetails({
  productId,
}: {
  productId: string;
}) {
  const router = useRouter();

  const {
    accountRole,
    accountChecked,
    cart,
    addItem,
  } = useCart();

  const [product, setProduct] = useState<PublicProduct | null>(null);

  const [status, setStatus] = useState<PageStatus>('loading');

  const [error, setError] = useState('');

  const [selectedImage, setSelectedImage] = useState('');

  const [reloadKey, setReloadKey] = useState(0);

  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProduct() {
      setStatus('loading');
      setError('');

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/products/${encodeURIComponent(productId)}`,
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

        const result =
          (await response.json()) as ProductDetailsResponse;

        if (response.status === 404) {
          setProduct(null);
          setStatus('not-found');
          return;
        }

        if (
          !response.ok ||
          !result.success ||
          !result.data?.product
        ) {
          throw new Error(
            result.message || 'Unable to retrieve product details.',
          );
        }

        const item = result.data.product;

        setProduct(item);
        setSelectedImage(item.thumbnailUrl || '');
        setStatus('success');
      } catch (caughtError) {
        if (
          caughtError instanceof Error &&
          caughtError.name === 'AbortError'
        ) {
          return;
        }

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'Something went wrong while loading this product.',
        );

        setProduct(null);
        setStatus('error');
      }
    }

    void loadProduct();

    return () => controller.abort();
  }, [productId, reloadKey]);

  if (status === 'loading') {
    return <LoadingState />;
  }

  if (status === 'not-found') {
    return <NotFoundState />;
  }

  if (status === 'error' || !product) {
    return (
      <ErrorState
        message={error || 'Product information is unavailable.'}
        onRetry={() => setReloadKey((current) => current + 1)}
      />
    );
  }

  // The Product is guaranteed to exist after the loading/error checks.
  const currentProduct = product;

  // Keep the button synchronized with the shared Buyer Cart.
  const isInCart =
    accountRole === 'buyer' &&
    Boolean(
      cart?.items.some(
        item => item.productId === currentProduct.id,
      ),
    );

  // Add the current Product to the authenticated Buyer's Cart.
  async function handleAddToCart() {
    // Avoid sending a request before account verification finishes.
    if (!accountChecked) {
      toast.info('Checking your account. Please try again in a moment.');
      return;
    }

    // Guests must sign in before adding a Product.
    // The Login page will return them to this Product Details page.
    if (!accountRole) {
      const callbackURL = `/products/${encodeURIComponent(productId)}`;

      router.push(
        `/login?callbackURL=${encodeURIComponent(callbackURL)}`,
      );

      return;
    }

    // Only Buyers can use the Shopping Cart.
    if (accountRole !== 'buyer') {
      toast.error('Only Buyer accounts can add products to the cart.');
      return;
    }

    // Prevent duplicate additions.
    if (isInCart) {
      toast.info('This product is already in your cart.');
      return;
    }

    try {
      setAddingToCart(true);

      const added = await addItem(currentProduct.id);

      if (added) {
        toast.success(`${currentProduct.name} added to your cart.`);
      } else {
        toast.info('This product is already in your cart.');
      }
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to add this product to your cart.',
      );
    } finally {
      setAddingToCart(false);
    }
  }

  const currentPrice =
    product.discountPrice ?? product.regularPrice;

  const hasDiscount =
    product.discountPrice !== null &&
    product.discountPrice < product.regularPrice;

  const savingsPercentage = hasDiscount
    ? Math.round(
        ((product.regularPrice - product.discountPrice!) /
          product.regularPrice) *
          100,
      )
    : 0;

  const images = Array.from(
    new Set(
      [product.thumbnailUrl, ...product.previewImages].filter(Boolean),
    ),
  );

  return (
    <main className="min-h-screen bg-[#f8fafc]">
      {/* Product Details Hero */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
            <Link
              href="/"
              className="transition hover:text-teal-700"
            >
              Home
            </Link>

            <span>/</span>

            <Link
              href="/products"
              className="transition hover:text-teal-700"
            >
              Marketplace
            </Link>

            <span>/</span>

            <span className="text-slate-700">
              {product.category}
            </span>
          </div>
        </div>
      </section>

      {/* Main Product Content */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 transition hover:text-teal-900"
        >
          ← Back to Marketplace
        </Link>

        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
          {/* Image Gallery */}
          <div>
            <div className="relative aspect-[16/11] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              {selectedImage ? (
                <img
                  src={selectedImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-5xl text-slate-300">
                  ◇
                </div>
              )}

              {hasDiscount && (
                <span className="absolute left-5 top-5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg">
                  Save {savingsPercentage}%
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(image)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={selectedImage === image}
                    className={`aspect-[16/10] overflow-hidden rounded-xl border-2 bg-white transition ${
                      selectedImage === image
                        ? 'border-teal-500 shadow-md'
                        : 'border-transparent hover:border-teal-300'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} preview ${index + 1}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Product Description */}
            <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
                About this product
              </p>

              <h2 className="mt-3 text-2xl font-bold text-[#101b32]">
                Product Description
              </h2>

              <p className="mt-5 whitespace-pre-line text-sm leading-8 text-slate-600">
                {product.description}
              </p>
            </div>

            {/* Tags */}
            {product.tags.length > 0 && (
              <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="text-lg font-bold text-[#101b32]">
                  Product Tags
                </h2>

                <div className="mt-4 flex flex-wrap gap-2">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Product Information and Purchase Panel */}
          <aside className="space-y-6 lg:sticky lg:top-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">
                  {product.category}
                </span>

                {hasDiscount && (
                  <span className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
                    {savingsPercentage}% OFF
                  </span>
                )}
              </div>

              <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#101b32] sm:text-4xl">
                {product.name}
              </h1>

              <p className="mt-5 text-sm leading-7 text-slate-500">
                {product.shortDescription}
              </p>

              {/* Rating */}
              <div className="mt-6 flex flex-wrap items-center gap-4 border-b border-slate-100 pb-6">
                {product.reviewCount > 0 ? (
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-amber-500">
                      ★ {product.averageRating.toFixed(1)}
                    </span>

                    <span className="text-xs text-slate-400">
                      ({product.reviewCount} reviews)
                    </span>
                  </div>
                ) : (
                  <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                    No customer reviews yet
                  </span>
                )}

                <span className="text-xs text-slate-400">
                  {product.totalSales} sales
                </span>
              </div>

              {/* Price */}
              <div className="py-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Product Price
                </p>

                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <span className="text-4xl font-extrabold tracking-tight text-[#101b32]">
                    {formatCurrency(currentPrice)}
                  </span>

                  {hasDiscount && (
                    <span className="text-base text-slate-400 line-through">
                      {formatCurrency(product.regularPrice)}
                    </span>
                  )}
                </div>

                {hasDiscount && (
                  <p className="mt-2 text-xs font-semibold text-emerald-700">
                    You save{' '}
                    {formatCurrency(
                      product.regularPrice - product.discountPrice!,
                    )}{' '}
                    on this product.
                  </p>
                )}
              </div>

              {/* Purchase Actions */}
              <div className="space-y-3 border-t border-slate-100 pt-6">
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-xl bg-[#101b32] px-6 py-4 text-sm font-bold text-white opacity-60"
                  title="Checkout will be available in a later update."
                >
                  Buy Now — Coming Soon
                </button>

                <button
                  type="button"
                  onClick={() => void handleAddToCart()}
                  disabled={addingToCart || isInCart}
                  className="w-full rounded-xl border border-teal-500 bg-white px-6 py-4 text-sm font-bold text-teal-800 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {addingToCart
                    ? 'Adding to Cart...'
                    : isInCart
                      ? 'Added to Cart ✓'
                      : 'Add to Cart'}
                </button>

                <p className="text-center text-xs leading-6 text-slate-400">
                  Add this product to your cart. Review your items and continue
                  to checkout from your shopping cart.
                </p>
              </div>
            </div>

            {/* Seller Information */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                Created by
              </p>

              <div className="mt-4 flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-xl font-bold text-teal-800">
                  {(product.seller.name || 'P')
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <h2 className="font-bold text-[#101b32]">
                    {product.seller.name || 'PixelMart Creator'}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Independent Digital Creator
                  </p>
                </div>
              </div>
            </div>

            {/* File Information */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="font-bold text-[#101b32]">
                Product Information
              </h2>

              <div className="mt-5 divide-y divide-slate-100">
                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-slate-500">
                    File Format
                  </span>

                  <span className="text-sm font-semibold uppercase text-slate-800">
                    {product.fileType || 'Unavailable'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-slate-500">
                    File Size
                  </span>

                  <span className="text-sm font-semibold text-slate-800">
                    {formatFileSize(product.fileSize)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-slate-500">
                    Listed On
                  </span>

                  <span className="text-sm font-semibold text-slate-800">
                    {formatDate(product.createdAt)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs text-slate-500">
                    Last Updated
                  </span>

                  <span className="text-sm font-semibold text-slate-800">
                    {formatDate(product.updatedAt)}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Marketplace CTA */}
      <section className="border-t border-slate-200 bg-white px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#101b32]">
              Discover more digital resources.
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Explore other products and creative collections on PixelMart.
            </p>
          </div>

          <Link
            href="/products"
            className="rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-[#101b32] transition hover:bg-teal-400"
          >
            Explore Marketplace ↗
          </Link>
        </div>
      </section>
    </main>
  );
}

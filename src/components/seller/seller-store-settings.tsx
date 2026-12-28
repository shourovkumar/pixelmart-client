'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

interface StoreSettings {
  storeName: string;
  storeDescription: string;
  storeImage?: string | null;
  status: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

interface StoreLoadData {
  role: string;
  accountStatus: string;
  application: StoreSettings | null;
}

interface StoreUpdateData {
  store: {
    storeName: string;
    storeDescription: string;
    storeImage: string | null;
    updatedAt: string;
  };
}

export default function SellerStoreSettings() {
  const [storeName, setStoreName] = useState('');
  const [description, setDescription] = useState('');
  const [storeImage, setStoreImage] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStore() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          API_BASE_URL + '/api/seller-applications/me',
          {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          },
        );

        const result =
          await response.json() as ApiResponse<StoreLoadData>;

        if (
          !response.ok ||
          !result.success ||
          !result.data?.application ||
          result.data.role !== 'seller'
        ) {
          throw new Error(
            result.message || 'Unable to load your approved store settings.',
          );
        }

        if (result.data.application.status !== 'approved') {
          throw new Error('Your store must be approved before you can edit it.');
        }

        setStoreName(result.data.application.storeName || '');
        setDescription(result.data.application.storeDescription || '');
        setStoreImage(result.data.application.storeImage || '');
        setPreviewFailed(false);
      } catch (caughtError) {
        if (
          caughtError instanceof Error &&
          caughtError.name === 'AbortError'
        ) return;

        const message = caughtError instanceof Error
          ? caughtError.message
          : 'Unable to load store settings.';

        setError(message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadStore();
    return () => controller.abort();
  }, [retryKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    const normalizedName = storeName.trim();
    const normalizedDescription = description.trim();
    const normalizedImage = storeImage.trim();

    if (normalizedName.length < 3 || normalizedName.length > 80) {
      toast.warning('Store name must contain 3–80 characters.');
      return;
    }

    if (
      normalizedDescription.length < 30 ||
      normalizedDescription.length > 1200
    ) {
      toast.warning('Store description must contain 30–1200 characters.');
      return;
    }

    if (normalizedImage) {
      try {
        const url = new URL(normalizedImage);

        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Invalid protocol');
        }
      } catch {
        toast.warning('Enter a valid HTTP or HTTPS image URL.');
        return;
      }
    }

    try {
      setSaving(true);

      const response = await fetch(
        API_BASE_URL + '/api/seller-applications/store',
        {
          method: 'PATCH',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            storeName: normalizedName,
            storeDescription: normalizedDescription,
            storeImage: normalizedImage,
          }),
        },
      );

      const result =
        await response.json() as ApiResponse<StoreUpdateData>;

      if (!response.ok || !result.success || !result.data?.store) {
        throw new Error(result.message || 'Unable to save store settings.');
      }

      setStoreName(result.data.store.storeName);
      setDescription(result.data.store.storeDescription);
      setStoreImage(result.data.store.storeImage || '');
      setPreviewFailed(false);

      window.dispatchEvent(new Event('pixelmart:auth-changed'));

      toast.success('Store settings updated successfully.', {
        description: 'Your public Creator Storefront has been updated.',
      });
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to save store settings.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="animate-pulse rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="h-6 w-48 rounded bg-slate-200" />
        <div className="mt-5 h-24 rounded-xl bg-slate-100" />
        <div className="mt-4 h-32 rounded-xl bg-slate-100" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-3xl border border-red-200 bg-red-50 p-6"
      >
        <h2 className="font-bold text-red-900">
          Unable to load Store Settings
        </h2>
        <p className="mt-2 text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => setRetryKey(value => value + 1)}
          className="mt-4 rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white"
        >
          Try Again
        </button>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
          Creator Studio
        </p>

        <h2 className="mt-2 text-2xl font-bold text-[#101b32] sm:text-3xl">
          Store Settings
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
          Customize your public Creator Storefront. Your changes will appear
          on your creator profile and the homepage creator showcase.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-teal-100 to-blue-100 text-3xl font-extrabold text-teal-800">
            {storeName.trim().charAt(0).toUpperCase() || 'S'}

            {storeImage && !previewFailed && (
              <img
                src={storeImage}
                alt="Store profile preview"
                referrerPolicy="no-referrer"
                onError={() => setPreviewFailed(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>

          <div>
            <p className="font-bold text-[#101b32]">
              Store Profile Image
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Add a public HTTPS image URL. Leave empty to use your account
              profile image as a fallback.
            </p>
          </div>
        </div>

        <div>
          <label
            htmlFor="seller-store-name"
            className="mb-2 block text-sm font-semibold text-slate-800"
          >
            Store Name
          </label>

          <input
            id="seller-store-name"
            value={storeName}
            onChange={event => setStoreName(event.target.value)}
            minLength={3}
            maxLength={80}
            required
            disabled={saving}
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
          />

          <p className="mt-1 text-right text-xs text-slate-400">
            {storeName.length}/80
          </p>
        </div>

        <div>
          <label
            htmlFor="seller-store-image"
            className="mb-2 block text-sm font-semibold text-slate-800"
          >
            Store Image URL
          </label>

          <input
            id="seller-store-image"
            type="url"
            value={storeImage}
            onChange={event => {
              setStoreImage(event.target.value);
              setPreviewFailed(false);
            }}
            maxLength={2048}
            disabled={saving}
            placeholder="https://example.com/your-store-image.jpg"
            className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label
              htmlFor="seller-store-description"
              className="text-sm font-semibold text-slate-800"
            >
              Store Description
            </label>

            <span className="text-xs text-slate-400">
              {description.length}/1200
            </span>
          </div>

          <textarea
            id="seller-store-description"
            value={description}
            onChange={event => setDescription(event.target.value)}
            minLength={30}
            maxLength={1200}
            rows={6}
            required
            disabled={saving}
            className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
          />
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs leading-5 text-slate-500">
            Only your own active, approved store can be updated.
          </p>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Saving Store Settings...' : 'Save Store Settings'}
          </button>
        </div>
      </form>
    </section>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import {
  uploadFileSigned,
  type SignedUploadDetails,
} from '../../lib/supabase-upload';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const MAX_FILE_SIZE = 45 * 1024 * 1024;

const categories = [
  'Website Templates',
  'UI Kits',
  'Source Code',
  'Graphics & Illustrations',
  'E-books',
  'Presentation Templates',
  'Other',
] as const;

interface UploadIntentResponse {
  success: boolean;
  message: string;
  data?: SignedUploadDetails & {
    signedUrl: string;
    expiresInSeconds: number;
    uploadProof: string;
  };
}

interface CreateProductResponse {
  success: boolean;
  message: string;
  data?: {
    product?: {
      id: string;
      status: string;
      name: string;
    };
  };
}

type UploadStatus = 'idle' | 'requesting' | 'uploading' | 'submitting';

export default function ProductUploadForm() {
  const [name, setName] = useState('');
  const [category, setCategory] =
    useState<(typeof categories)[number]>('Website Templates');

  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [previewImages, setPreviewImages] = useState('');
  const [regularPrice, setRegularPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [tags, setTags] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isBusy = uploadStatus !== 'idle';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (!selectedFile) {
      setError('Please select your digital product file.');
      toast.error('Please select your digital product file.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('The maximum product file size is 45 MB.');
      toast.error('The maximum product file size is 45 MB.');
      return;
    }

    const contentType =
      selectedFile.type || 'application/octet-stream';

    const parsedRegularPrice = Number(regularPrice);
    const parsedDiscountPrice =
      discountPrice.trim() === '' ? undefined : Number(discountPrice);

    if (
      !Number.isFinite(parsedRegularPrice) ||
      parsedRegularPrice <= 0
    ) {
      setError('Please enter a valid regular price.');
      toast.error('Please enter a valid regular price.');
      return;
    }

    if (
      parsedDiscountPrice !== undefined &&
      (!Number.isFinite(parsedDiscountPrice) ||
        parsedDiscountPrice <= 0 ||
        parsedDiscountPrice >= parsedRegularPrice)
    ) {
      setError('Discount price must be lower than regular price.');
      toast.error('Discount price must be lower than regular price.');
      return;
    }

    try {
      // 1. Request a signed upload permission from the Express backend.
      setUploadStatus('requesting');

      const intentResponse = await fetch(
        `${API_BASE_URL}/api/products/upload-intent`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            fileName: selectedFile.name,
            contentType,
            sizeBytes: selectedFile.size,
          }),
        },
      );

      const intentResult =
        (await intentResponse.json()) as UploadIntentResponse;

      if (
        !intentResponse.ok ||
        !intentResult.success ||
        !intentResult.data
      ) {
        throw new Error(
          intentResult.message || 'Unable to create upload permission.',
        );
      }

      const {
        uploadProof,
        signedUrl: _signedUrl,
        expiresInSeconds: _expiresInSeconds,
        ...signedDetails
      } = intentResult.data;

      // 2. Upload directly to the private Supabase bucket.
      setUploadStatus('uploading');

      await uploadFileSigned({
        file: selectedFile,
        signedDetails,
      });

      // 3. Submit product metadata to the Express backend.
      setUploadStatus('submitting');

      const productResponse = await fetch(
        `${API_BASE_URL}/api/products`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            name,
            category,
            shortDescription,
            description,
            thumbnailUrl,
            previewImages: previewImages
              .split('\n')
              .map((url) => url.trim())
              .filter(Boolean),
            regularPrice: parsedRegularPrice,
            ...(parsedDiscountPrice !== undefined
              ? { discountPrice: parsedDiscountPrice }
              : {}),
            tags: tags
              .split(',')
              .map((tag) => tag.trim())
              .filter(Boolean),
            file: {
              storageKey: signedDetails.storageKey,
              originalName: selectedFile.name,
              contentType,
              sizeBytes: selectedFile.size,
              uploadProof,
            },
          }),
        },
      );

      const productResult =
        (await productResponse.json()) as CreateProductResponse;

      if (!productResponse.ok || !productResult.success) {
        throw new Error(
          productResult.message || 'Unable to submit the product.',
        );
      }

      setSuccess(
        'Your product has been submitted successfully and is awaiting Admin approval.',
      );

      toast.success('Product submitted successfully', {
        description: 'Your product is now waiting for Admin approval.',
      });

      setName('');
      setShortDescription('');
      setDescription('');
      setThumbnailUrl('');
      setPreviewImages('');
      setRegularPrice('');
      setDiscountPrice('');
      setTags('');
      setSelectedFile(null);

      const fileInput = document.getElementById(
        'product-file',
      ) as HTMLInputElement | null;

      if (fileInput) {
        fileInput.value = '';
      }
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'Something went wrong while submitting your product.';

      setError(message);

      toast.error('Product submission failed', {
        description: message,
      });
    } finally {
      setUploadStatus('idle');
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-700">
          Seller Studio
        </p>

        <h2 className="mt-2 text-2xl font-bold text-[#101b32] sm:text-3xl">
          Create a digital product
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
          Share your creative work with the PixelMart community.
          Every new product is reviewed by our Admin team before
          appearing in the marketplace.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800"
        >
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-7">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="md:col-span-2">
            <label
              htmlFor="product-name"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Product Name
            </label>

            <input
              id="product-name"
              required
              minLength={3}
              maxLength={100}
              disabled={isBusy}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Premium SaaS Dashboard UI Kit"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="product-category"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Category
            </label>

            <select
              id="product-category"
              value={category}
              disabled={isBusy}
              onChange={(event) =>
                setCategory(event.target.value as (typeof categories)[number])
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="thumbnail-url"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Thumbnail Image URL
            </label>

            <input
              id="thumbnail-url"
              type="url"
              required
              disabled={isBusy}
              value={thumbnailUrl}
              onChange={(event) => setThumbnailUrl(event.target.value)}
              placeholder="https://example.com/thumbnail.jpg"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="short-description"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Short Description
            </label>

            <textarea
              id="short-description"
              required
              minLength={10}
              maxLength={200}
              rows={2}
              disabled={isBusy}
              value={shortDescription}
              onChange={(event) => setShortDescription(event.target.value)}
              placeholder="A brief introduction to your product..."
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />

            <p className="mt-1 text-right text-xs text-slate-400">
              {shortDescription.length}/200
            </p>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="product-description"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Full Description
            </label>

            <textarea
              id="product-description"
              required
              minLength={20}
              maxLength={10000}
              rows={6}
              disabled={isBusy}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe features, included files, compatibility, and usage..."
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="regular-price"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Regular Price (USD)
            </label>

            <input
              id="regular-price"
              type="number"
              min="0.01"
              step="0.01"
              required
              disabled={isBusy}
              value={regularPrice}
              onChange={(event) => setRegularPrice(event.target.value)}
              placeholder="29.99"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="discount-price"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Discount Price (Optional)
            </label>

            <input
              id="discount-price"
              type="number"
              min="0.01"
              step="0.01"
              disabled={isBusy}
              value={discountPrice}
              onChange={(event) => setDiscountPrice(event.target.value)}
              placeholder="19.99"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="preview-images"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Preview Image URLs
              <span className="ml-2 font-normal text-slate-400">
                (Optional, one URL per line, maximum 8)
              </span>
            </label>

            <textarea
              id="preview-images"
              rows={3}
              disabled={isBusy}
              value={previewImages}
              onChange={(event) => setPreviewImages(event.target.value)}
              placeholder={'https://example.com/preview-1.jpg\nhttps://example.com/preview-2.jpg'}
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="product-tags"
              className="mb-2 block text-sm font-semibold text-slate-800"
            >
              Tags
              <span className="ml-2 font-normal text-slate-400">
                (Comma separated, maximum 10)
              </span>
            </label>

            <input
              id="product-tags"
              disabled={isBusy}
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="react, dashboard, admin panel, saas"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
          <label
            htmlFor="product-file"
            className="mb-3 block text-sm font-semibold text-slate-800"
          >
            Digital Product File
          </label>

          <input
            id="product-file"
            type="file"
            required
            disabled={isBusy}
            accept=".zip,.rar,.7z,.pdf,.psd,.ai,.eps,.fig,.sketch,.xd,.html,.css,.js,.ts,.json,.png,.jpg,.jpeg,.svg,.mp4"
            onChange={(event) =>
              setSelectedFile(event.target.files?.[0] ?? null)
            }
            className="block w-full cursor-pointer text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#101b32] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-white hover:file:bg-teal-800 disabled:opacity-50"
          />

          <p className="mt-3 text-xs leading-6 text-slate-500">
            Supported formats: ZIP, RAR, 7Z, PDF, PSD, AI, EPS,
            FIG, Sketch, XD, HTML, CSS, JS, TS, JSON, PNG, JPG,
            SVG and MP4. Maximum size: 45 MB.
          </p>

          {selectedFile && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
              <p className="break-all text-sm font-semibold text-slate-800">
                {selectedFile.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          )}
        </div>

        {uploadStatus !== 'idle' && (
          <div
            className="rounded-xl border border-teal-100 bg-teal-50 p-4"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3 text-sm font-semibold text-teal-900">
              {uploadStatus === 'uploading' && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-600 border-t-transparent" />
              )}

              <span>
                {uploadStatus === 'requesting' && 'Preparing secure upload...'}
                {uploadStatus === 'uploading' && 'Uploading product file securely...'}
                {uploadStatus === 'submitting' && 'Saving product information...'}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-6 text-slate-500">
            Your product will remain Pending until an Admin reviews it.
          </p>

          <button
            type="submit"
            disabled={isBusy}
            className="rounded-xl bg-[#101b32] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploadStatus === 'requesting' && 'Preparing...'}
            {uploadStatus === 'uploading' && 'Uploading...'}
            {uploadStatus === 'submitting' && 'Submitting...'}
            {uploadStatus === 'idle' && 'Upload & Submit Product'}
          </button>
        </div>
      </form>
    </section>
  );
}

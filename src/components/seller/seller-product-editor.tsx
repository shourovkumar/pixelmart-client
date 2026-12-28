'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const CATEGORIES = [
  'Website Templates',
  'UI Kits',
  'Source Code',
  'Graphics & Illustrations',
  'E-books',
  'Presentation Templates',
  'Other',
] as const;

interface EditableProduct {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  thumbnailUrl: string;
  previewImages: string[];
  regularPrice: number;
  discountPrice: number | null;
  tags: string[];
  file: {
    originalName: string;
    sizeBytes: number;
  };
  status: string;
}

export default function SellerProductEditor({
  product,
  onClose,
  onSaved,
}: {
  product: EditableProduct;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(product.name);
  const [category, setCategory] = useState(product.category);
  const [shortDescription, setShortDescription] = useState(product.shortDescription);
  const [description, setDescription] = useState(product.description || '');
  const [thumbnailUrl, setThumbnailUrl] = useState(product.thumbnailUrl);
  const [previewImages, setPreviewImages] = useState((product.previewImages || []).join('\n'));
  const [regularPrice, setRegularPrice] = useState(String(product.regularPrice));
  const [discountPrice, setDiscountPrice] = useState(
    product.discountPrice === null ? '' : String(product.discountPrice),
  );
  const [tags, setTags] = useState((product.tags || []).join(', '));
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const regular = Number(regularPrice);
    const discount = discountPrice.trim() ? Number(discountPrice) : undefined;
    const images = previewImages.split('\n').map(value => value.trim()).filter(Boolean);
    const productTags = tags.split(',').map(value => value.trim()).filter(Boolean);

    if (!Number.isFinite(regular) || regular <= 0) {
      toast.warning('Enter a valid regular price.');
      return;
    }

    if (
      discount !== undefined &&
      (!Number.isFinite(discount) || discount <= 0 || discount >= regular)
    ) {
      toast.warning('Discount price must be lower than regular price.');
      return;
    }

    if (images.length > 8 || productTags.length > 10) {
      toast.warning('Use up to 8 preview images and 10 tags.');
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        API_BASE_URL + '/api/products/' + product.id,
        {
          method: 'PATCH',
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
            previewImages: images,
            regularPrice: regular,
            ...(discount !== undefined ? { discountPrice: discount } : {}),
            tags: productTags,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to update product.');
      }

      toast.success('Product updated successfully', {
        description: product.status === 'approved'
          ? 'It has returned to Pending for Admin re-approval.'
          : 'Your product information has been saved.',
      });

      onSaved();
    } catch (error) {
      toast.error('Could not update product', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-product-edit-title"
        className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Seller Studio
            </p>
            <h2 id="seller-product-edit-title" className="mt-1 text-xl font-bold text-slate-900">
              Edit Product
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close product editor"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-500 hover:bg-slate-50 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-7">
          <div className="rounded-xl border border-teal-100 bg-teal-50 p-3 text-xs leading-5 text-teal-900">
            Your private digital product file remains unchanged. Editing an approved product sends it back for Admin re-approval. Existing purchases, reviews and sales history are preserved.
          </div>

          <div>
            <label htmlFor="edit-product-name" className="mb-2 block text-sm font-semibold text-slate-800">
              Product Name
            </label>
            <input
              id="edit-product-name"
              required
              minLength={3}
              maxLength={100}
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-product-category" className="mb-2 block text-sm font-semibold text-slate-800">
                Category
              </label>
              <select
                id="edit-product-category"
                value={category}
                onChange={event => setCategory(event.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
              >
                {CATEGORIES.map(item => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="edit-product-thumbnail" className="mb-2 block text-sm font-semibold text-slate-800">
                Thumbnail URL
              </label>
              <input
                id="edit-product-thumbnail"
                type="url"
                required
                value={thumbnailUrl}
                onChange={event => setThumbnailUrl(event.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-product-short-description" className="mb-2 block text-sm font-semibold text-slate-800">
              Short Description
            </label>
            <textarea
              id="edit-product-short-description"
              required
              minLength={10}
              maxLength={200}
              rows={2}
              value={shortDescription}
              onChange={event => setShortDescription(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="edit-product-description" className="mb-2 block text-sm font-semibold text-slate-800">
              Full Description
            </label>
            <textarea
              id="edit-product-description"
              required
              minLength={20}
              maxLength={10000}
              rows={6}
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-product-regular-price" className="mb-2 block text-sm font-semibold text-slate-800">
                Regular Price (USD)
              </label>
              <input
                id="edit-product-regular-price"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={regularPrice}
                onChange={event => setRegularPrice(event.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="edit-product-discount-price" className="mb-2 block text-sm font-semibold text-slate-800">
                Discount Price (Optional)
              </label>
              <input
                id="edit-product-discount-price"
                type="number"
                min="0.01"
                step="0.01"
                value={discountPrice}
                onChange={event => setDiscountPrice(event.target.value)}
                disabled={saving}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-product-previews" className="mb-2 block text-sm font-semibold text-slate-800">
              Preview Image URLs (one per line, maximum 8)
            </label>
            <textarea
              id="edit-product-previews"
              rows={3}
              value={previewImages}
              onChange={event => setPreviewImages(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="edit-product-tags" className="mb-2 block text-sm font-semibold text-slate-800">
              Tags (comma separated, maximum 10)
            </label>
            <input
              id="edit-product-tags"
              value={tags}
              onChange={event => setTags(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Private product file</p>
            <p className="mt-2 break-all text-sm font-semibold text-slate-800">{product.file.originalName}</p>
            <p className="mt-1 text-xs text-slate-500">
              {(product.file.sizeBytes / (1024 * 1024)).toFixed(2)} MB · This file is not replaced by metadata editing.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? 'Saving Changes...' : 'Save Product Changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

export default function SellerProductArchiveDialog({
  product,
  onClose,
  onArchived,
}: {
  product: { id: string; name: string };
  onClose: () => void;
  onArchived: () => void;
}) {
  const [saving, setSaving] = useState(false);

  async function handleArchive() {
    if (saving) return;

    try {
      setSaving(true);

      const response = await fetch(
        API_BASE_URL + '/api/products/' + product.id + '/archive',
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to archive product.');
      }

      toast.success('Product archived', {
        description: 'It is no longer available for new purchases. Existing purchase records remain intact.',
      });

      onArchived();
    } catch (error) {
      toast.error('Could not archive product', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-archive-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Seller Studio</p>
        <h2 id="seller-archive-title" className="mt-2 text-xl font-bold text-slate-900">
          Archive this product?
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          <strong>{product.name}</strong> will no longer be available for new purchases. Its private file, reviews and existing order history will be preserved.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleArchive()}
            disabled={saving}
            className="rounded-xl bg-slate-800 px-5 py-3 text-sm font-bold text-white hover:bg-slate-900 disabled:opacity-50"
          >
            {saving ? 'Archiving...' : 'Confirm Archive'}
          </button>
        </div>
      </section>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

export default function AdminProductDeleteDialog({
  product,
  onClose,
  onFinished,
}: {
  product: { id: string; name: string };
  onClose: () => void;
  onFinished: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (deleting) return;

    try {
      setDeleting(true);

      const response = await fetch(
        API_BASE_URL + '/api/admin/products/' + product.id,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: { Accept: 'application/json' },
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || 'Unable to delete product.');
      }

      toast.success('Product removed from marketplace', {
        description: result.data.message ||
          'The product was archived and its historical records were preserved.',
      });

      onFinished();
    } catch (error) {
      toast.error('Product deletion failed', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[170] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-delete-product-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-red-700">Admin moderation</p>
        <h2 id="admin-delete-product-title" className="mt-2 text-xl font-bold text-slate-900">
          Remove this product?
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          <strong>{product.name}</strong> will be removed from the public marketplace. Its database record, customer reviews, purchase history, and private download file will be preserved for existing Buyers and platform records.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={deleting}
            className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {deleting ? 'Removing...' : 'Confirm Removal'}
          </button>
        </div>
      </section>
    </div>
  );
}

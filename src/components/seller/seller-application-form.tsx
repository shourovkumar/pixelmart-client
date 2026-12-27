'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000').replace(
  /\/$/,
  '',
);

type ApplicationStatus = 'pending' | 'approved' | 'rejected';
type UserRole = 'admin' | 'seller' | 'buyer';

interface SellerApplication {
  storeName: string;
  storeDescription: string;
  contactEmail?: string;
  contactPhone?: string;
  status: ApplicationStatus;
  appliedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
}

interface MyApplicationData {
  role: UserRole;
  accountStatus: 'active' | 'blocked';
  application: SellerApplication | null;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
}

type ViewState = 'loading' | 'guest' | 'ready' | 'blocked' | 'error';

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function StatusPanel({
  status,
  application,
}: {
  status: ApplicationStatus;
  application: SellerApplication;
}) {
  const config = {
    pending: {
      title: 'Application Under Review',
      description:
        'Your application has been received. Our team will review your store information.',
      style: 'border-amber-200 bg-amber-50 text-amber-900',
      badge: 'Pending Review',
    },
    approved: {
      title: 'Your Seller Application Was Approved',
      description:
        'Congratulations! You can now access your Seller Dashboard and manage your digital store.',
      style: 'border-teal-200 bg-teal-50 text-teal-900',
      badge: 'Approved',
    },
    rejected: {
      title: 'Application Not Approved',
      description:
        'Your application was not approved. Review the feedback below before submitting again.',
      style: 'border-red-200 bg-red-50 text-red-900',
      badge: 'Rejected',
    },
  }[status];

  return (
    <div className={`rounded-2xl border p-6 ${config.style}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{config.title}</h2>

        <span className="rounded-full border border-current/20 bg-white/70 px-3 py-1 text-xs font-bold">
          {config.badge}
        </span>
      </div>

      <p className="mt-3 text-sm leading-7 opacity-90">{config.description}</p>

      <div className="mt-5 grid gap-3 rounded-xl border border-current/10 bg-white/70 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs opacity-70">Store Name</p>
          <p className="mt-1 font-semibold">{application.storeName}</p>
        </div>

        <div>
          <p className="text-xs opacity-70">Submitted At</p>
          <p className="mt-1 font-semibold">{formatDate(application.appliedAt)}</p>
        </div>
      </div>

      {status === 'rejected' && application.rejectionReason && (
        <div className="mt-4 rounded-xl border border-red-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-red-800">Admin Feedback</p>

          <p className="mt-2 text-sm leading-7 text-red-700">{application.rejectionReason}</p>
        </div>
      )}

      {status === 'approved' && (
        <Link
          href="/dashboard/seller"
          className="mt-5 inline-flex rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-800"
        >
          Open Seller Dashboard →
        </Link>
      )}
    </div>
  );
}

export default function SellerApplicationForm() {
  const [view, setView] = useState<ViewState>('loading');
  const [account, setAccount] = useState<MyApplicationData | null>(null);
  const [error, setError] = useState('');

  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadApplication() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/seller-applications/me`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        });

        const payload = (await response
          .json()
          .catch(() => null)) as ApiResponse<MyApplicationData> | null;

        if (response.status === 401) {
          setView('guest');
          return;
        }

        if (response.status === 403) {
          setError(payload?.message || 'Your account is not permitted to access this feature.');
          setView('blocked');
          return;
        }

        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(payload?.message || 'Unable to retrieve your application status.');
        }

        setAccount(payload.data);
        setView('ready');
      } catch (caughtError) {
        if (caughtError instanceof Error && caughtError.name === 'AbortError') {
          return;
        }

        const message =
          caughtError instanceof Error
            ? caughtError.message
            : 'Unable to load your Seller application.';

        setError(message);
        setView('error');
      }
    }

    void loadApplication();

    return () => controller.abort();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!account || account.role !== 'buyer') {
      toast.error('Only active Buyer accounts can apply.');
      return;
    }

    const normalizedStoreName = storeName.trim();
    const normalizedDescription = storeDescription.trim();

    if (normalizedStoreName.length < 3) {
      toast.warning('Store name must contain at least 3 characters.');
      return;
    }

    if (normalizedDescription.length < 30) {
      toast.warning('Store description must contain at least 30 characters.');
      return;
    }

    const body: {
      storeName: string;
      storeDescription: string;
      contactEmail?: string;
      contactPhone?: string;
    } = {
      storeName: normalizedStoreName,
      storeDescription: normalizedDescription,
    };

    if (contactEmail.trim()) {
      body.contactEmail = contactEmail.trim();
    }

    if (contactPhone.trim()) {
      body.contactPhone = contactPhone.trim();
    }

    try {
      setSubmitting(true);

      const response = await fetch(`${API_BASE_URL}/api/seller-applications`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });

      const payload = (await response.json().catch(() => null)) as ApiResponse<{
        application: SellerApplication;
      }> | null;

      if (!response.ok || !payload?.success || !payload.data?.application) {
        throw new Error(payload?.message || 'Unable to submit your Seller application.');
      }

      setAccount(previous =>
        previous
          ? {
              ...previous,
              application: payload.data!.application,
            }
          : previous,
      );

      setView('ready');

      setStoreName('');
      setStoreDescription('');
      setContactEmail('');
      setContactPhone('');

      toast.success('Seller application submitted successfully.', {
        description: 'You can track your application status on this page.',
      });
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Something went wrong while submitting your application.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (view === 'loading') {
    return (
      <div className="flex min-h-72 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
          <p className="mt-4 text-sm text-slate-500">Loading your application status...</p>
        </div>
      </div>
    );
  }

  if (view === 'guest') {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <h2 className="text-2xl font-bold text-[#101b32]">Sign in to become a Seller</h2>

        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-500">
          Create a PixelMart account or sign in with your Buyer account to submit a Seller
          application.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white hover:bg-teal-800"
          >
            Login
          </Link>

          <Link
            href="/register"
            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 hover:border-teal-300"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (view === 'blocked' || view === 'error') {
    return (
      <div role="alert" className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
        <h2 className="text-xl font-bold text-red-900">
          {view === 'blocked' ? 'Access Restricted' : 'Unable to Load Application'}
        </h2>

        <p className="mt-3 text-sm leading-7 text-red-700">{error}</p>

        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-[#101b32] px-5 py-3 text-sm font-bold text-white"
        >
          Return Home
        </Link>
      </div>
    );
  }

  if (!account) {
    return null;
  }

  if (account.accountStatus === 'blocked') {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
        Your account is blocked. Contact the PixelMart administration team.
      </div>
    );
  }

  if (account.role === 'seller') {
    return account.application ? (
      <StatusPanel status="approved" application={account.application} />
    ) : (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 text-teal-900">
        <h2 className="text-xl font-bold">You are already a Seller.</h2>
        <Link href="/dashboard/seller" className="mt-4 inline-block font-bold underline">
          Open Seller Dashboard
        </Link>
      </div>
    );
  }

  if (account.role === 'admin') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold text-[#101b32]">Administrator Account</h2>
        <p className="mt-2 text-sm text-slate-500">
          Administrator accounts do not need to submit Seller applications.
        </p>
      </div>
    );
  }

  const application = account.application;

  if (application?.status === 'pending') {
    return <StatusPanel status="pending" application={application} />;
  }

  return (
    <div className="space-y-7">
      {application?.status === 'rejected' && (
        <StatusPanel status="rejected" application={application} />
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9"
      >
        <div className="border-b border-slate-100 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Seller Application
          </p>

          <h2 className="mt-3 text-2xl font-bold text-[#101b32]">
            Tell us about your digital store.
          </h2>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Introduce your store, describe the digital products you plan to sell, and provide your
            preferred contact information.
          </p>
        </div>

        <div className="mt-7 space-y-6">
          <div>
            <label htmlFor="store-name" className="mb-2 block text-sm font-semibold text-slate-800">
              Store Name *
            </label>

            <input
              id="store-name"
              value={storeName}
              onChange={event => setStoreName(event.target.value)}
              minLength={3}
              maxLength={80}
              required
              disabled={submitting}
              placeholder="e.g. PixelCraft Digital Studio"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label htmlFor="store-description" className="text-sm font-semibold text-slate-800">
                Store Description *
              </label>

              <span className="text-xs text-slate-400">{storeDescription.length}/1200</span>
            </div>

            <textarea
              id="store-description"
              value={storeDescription}
              onChange={event => setStoreDescription(event.target.value)}
              minLength={30}
              maxLength={1200}
              rows={6}
              required
              disabled={submitting}
              placeholder="Describe your store, the products you plan to sell and what makes your creative work valuable..."
              className="w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm leading-7 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-50"
            />

            <p className="mt-2 text-xs text-slate-400">
              Minimum 30 characters, maximum 1200 characters.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-email"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Contact Email
              </label>

              <input
                id="contact-email"
                type="email"
                value={contactEmail}
                onChange={event => setContactEmail(event.target.value)}
                maxLength={254}
                disabled={submitting}
                placeholder="store@example.com"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-phone"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Contact Phone
              </label>

              <input
                id="contact-phone"
                type="tel"
                value={contactPhone}
                onChange={event => setContactPhone(event.target.value)}
                minLength={7}
                maxLength={25}
                disabled={submitting}
                placeholder="+8801XXXXXXXXX"
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-sm font-semibold text-blue-900">Application Review</p>

          <p className="mt-2 text-xs leading-6 text-blue-800">
            Your application will be reviewed by PixelMart administrators. You will remain a Buyer
            until your application has been approved.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-7 w-full rounded-xl bg-[#101b32] px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {submitting ? 'Submitting Application...' : 'Submit Seller Application →'}
        </button>
      </form>
    </div>
  );
}

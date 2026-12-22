'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { signOut } from '../../lib/auth-client';

type DashboardRole = 'admin' | 'seller' | 'buyer';

interface DashboardGateProps {
  requiredRole: DashboardRole;
}

interface DashboardUser {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  accountStatus?: string;
}

interface ProfileResponse {
  success?: boolean;
  message?: string;
  data?: {
    user?: DashboardUser;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000';

const dashboardRoutes: Record<DashboardRole, string> = {
  admin: '/dashboard/admin',
  seller: '/dashboard/seller',
  buyer: '/dashboard/buyer',
};

const dashboardConfig: Record<
  DashboardRole,
  {
    label: string;
    title: string;
    description: string;
    sections: { title: string; description: string }[];
  }
> = {
  buyer: {
    label: 'Buyer Workspace',
    title: 'Your digital marketplace, organized.',
    description:
      'Manage your purchases, access your downloads, and keep track of your product reviews.',
    sections: [
      {
        title: 'My Purchases',
        description: 'Your order history will appear here.',
      },
      {
        title: 'My Downloads',
        description: 'Access your purchased digital products.',
      },
      {
        title: 'My Reviews',
        description: 'Manage your verified product reviews.',
      },
    ],
  },

  seller: {
    label: 'Seller Workspace',
    title: 'Build and grow your digital store.',
    description: 'Manage your products, monitor sales, and track your marketplace earnings.',
    sections: [
      {
        title: 'My Products',
        description: 'Create and manage your digital products.',
      },
      {
        title: 'Sales Overview',
        description: 'Monitor sales from your published products.',
      },
      {
        title: 'Earnings',
        description: 'Review your platform commission and earnings.',
      },
    ],
  },

  admin: {
    label: 'Admin Workspace',
    title: 'Manage the PixelMart marketplace.',
    description: 'Oversee users, review seller applications, and manage marketplace activities.',
    sections: [
      {
        title: 'User Management',
        description: 'Manage registered buyers and sellers.',
      },
      {
        title: 'Seller Applications',
        description: 'Review pending seller applications.',
      },
      {
        title: 'Product Management',
        description: 'Review and moderate submitted products.',
      },
    ],
  },
};

function isDashboardRole(role: unknown): role is DashboardRole {
  return role === 'admin' || role === 'seller' || role === 'buyer';
}

export default function DashboardGate({ requiredRole }: DashboardGateProps) {
  const router = useRouter();

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'blocked' | 'error'>('loading');

  const [message, setMessage] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function verifyAccess() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/users/me`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        });

        const payload = (await response.json().catch(() => null)) as ProfileResponse | null;

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        if (response.status === 403) {
          setMessage(payload?.message || 'Your account is not permitted to access this dashboard.');
          setStatus('blocked');
          return;
        }

        if (!response.ok) {
          throw new Error(payload?.message || 'Unable to verify dashboard access.');
        }

        const authenticatedUser = payload?.data?.user;

        if (!authenticatedUser || !isDashboardRole(authenticatedUser.role)) {
          throw new Error('Unable to verify your account role.');
        }

        // Redirect users who open another role's dashboard.
        if (authenticatedUser.role !== requiredRole) {
          router.replace(dashboardRoutes[authenticatedUser.role]);
          return;
        }

        setUser(authenticatedUser);
        setStatus('ready');
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        setMessage(
          error instanceof Error
            ? error.message
            : 'Something went wrong while verifying your account.',
        );

        setStatus('error');
      }
    }

    void verifyAccess();

    return () => {
      controller.abort();
    };
  }, [requiredRole, router]);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const result = await signOut();

      if (result.error) {
        throw new Error(result.error.message || 'Unable to log out.');
      }

      router.replace('/login');
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Logout failed. Please try again.');

      setStatus('error');
    } finally {
      setLoggingOut(false);
    }
  }

  if (status === 'loading') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa] px-4">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600" />
          <p className="mt-4 text-sm font-medium text-slate-600">Verifying your account...</p>
        </div>
      </main>
    );
  }

  if (status !== 'ready' || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f6fa] px-4">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h1 className="mt-5 text-xl font-bold text-slate-900">
            {status === 'blocked' ? 'Access Restricted' : 'Unable to Open Dashboard'}
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            {message || 'Please sign in again and try once more.'}
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => router.replace('/login')}
              className="rounded-xl bg-[#101b32] px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Go to Login
            </button>

            <Link href="/" className="text-sm font-medium text-teal-700">
              Return Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const config = dashboardConfig[requiredRole];

  return (
    <main className="min-h-screen bg-[#f4f6fa] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400 text-xl font-black text-[#101b32]">
              P
            </span>

            <span className="text-xl font-bold tracking-tight text-[#101b32]">PixelMart</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user.name || 'PixelMart User'}
              </p>

              <p className="text-xs text-slate-500">{config.label}</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
            >
              {loggingOut ? 'Signing out...' : 'Logout'}
            </button>
          </div>
        </header>

        <section className="mt-8 rounded-3xl bg-[#101b32] px-6 py-10 text-white sm:px-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
            {config.label}
          </p>

          <h1 className="mt-5 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
            {config.title}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">{config.description}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <span className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm">
              {user.role}
            </span>

            <span className="rounded-full border border-teal-300/20 bg-teal-300/10 px-4 py-2 text-sm text-teal-200">
              Active Account
            </span>
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">Your Workspace</h2>

            <p className="mt-1 text-sm text-slate-500">
              Your marketplace tools and account information.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {config.sections.map(section => (
              <article
                key={section.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-xl text-teal-700">
                  ✦
                </div>

                <h3 className="mt-5 font-bold text-slate-900">{section.title}</h3>

                <p className="mt-2 text-sm leading-6 text-slate-500">{section.description}</p>

                <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Coming soon
                </p>
              </article>
            ))}
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-400">
          © 2026 PixelMart. All rights reserved.
        </footer>
      </div>
    </main>
  );
}

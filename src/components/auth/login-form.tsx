'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { signIn, signOut } from '../../lib/auth-client';
import AuthShell from './auth-shell';

type Notice = {
  type: 'success' | 'error';
  message: string;
} | null;

type UserRole = 'admin' | 'seller' | 'buyer';

interface ProfileResponse {
  success?: boolean;
  message?: string;
  data?: {
    user?: {
      role?: string;
      accountStatus?: string;
    };
  };
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

const dashboardRoutes: Record<UserRole, string> = {
  admin: '/dashboard/admin',
  seller: '/dashboard/seller',
  buyer: '/dashboard/buyer',
};

function isUserRole(role: unknown): role is UserRole {
  return role === 'admin' || role === 'seller' || role === 'buyer';
}

function getSafeCallbackURL(): string | null {
  const requestedURL = new URLSearchParams(
    window.location.search,
  ).get('callbackURL');

  if (
    !requestedURL ||
    !requestedURL.startsWith('/') ||
    requestedURL.startsWith('//') ||
    requestedURL.startsWith('/\\')
  ) {
    return null;
  }

  try {
    const resolvedURL = new URL(
      requestedURL,
      window.location.origin,
    );

    if (resolvedURL.origin !== window.location.origin) {
      return null;
    }

    return (
      resolvedURL.pathname +
      resolvedURL.search +
      resolvedURL.hash
    );
  } catch {
    return null;
  }
}

export default function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (!email.trim() || !password) {
      setNotice({
        type: 'error',
        message: 'Please enter your email and password.',
      });
      return;
    }

    try {
      setLoading(true);

      // Step 1: Authenticate using Better Auth.
      const result = await signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setNotice({
          type: 'error',
          message: result.error.message || 'Login failed.',
        });
        return;
      }

      // Step 2: Ask the Express backend for the verified user role.
      const profileResponse = await fetch(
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

      const profileData = (await profileResponse
        .json()
        .catch(() => null)) as ProfileResponse | null;

      if (!profileResponse.ok) {
        const errorMessage =
          profileData?.message ||
          'Unable to verify your account. Please try again.';

        if (
          profileResponse.status === 401 ||
          profileResponse.status === 403
        ) {
          try {
            await signOut();
          } catch {
            // Keep the original authentication error.
          }
        }

        throw new Error(errorMessage);
      }

      // Step 3: Validate the role received from the backend.
      const role = profileData?.data?.user?.role;

      if (!isUserRole(role)) {
        try {
          await signOut();
        } catch {
          // Ignore cleanup failure.
        }

        throw new Error(
          'Your account has an invalid role. Please contact support.',
        );
      }

      // Step 4: Notify shared Navbar and Cart state.
      window.dispatchEvent(new Event('pixelmart:auth-changed'));

      // Step 5: Return to the requested internal page when valid.
      const callbackURL = getSafeCallbackURL();
      const destination = callbackURL ?? dashboardRoutes[role];

      setNotice({
        type: 'success',
        message: 'Login successful. Redirecting...',
      });

      router.replace(destination);
      router.refresh();
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to sign in. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 disabled:bg-slate-50';

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in to PixelMart"
      description="Access your account, discover new digital assets, and continue where you left off."
      footerText="New to PixelMart?"
      footerLinkText="Create an account"
      footerHref="/register"
    >
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {notice.message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="email"
            className="text-sm font-semibold text-slate-700"
          >
            Email address
          </label>

          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            required
            disabled={loading}
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="text-sm font-semibold text-slate-700"
          >
            Password
          </label>

          <div className="relative mt-2">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${inputClass} pr-20`}
              required
              disabled={loading}
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-teal-700 hover:text-teal-900"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center rounded-xl bg-[#101b32] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        <p className="text-center text-xs leading-6 text-slate-400">
          Your account is protected by PixelMart authentication.
        </p>
      </form>
    </AuthShell>
  );
}

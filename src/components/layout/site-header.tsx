'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { useCart } from '../cart/cart-provider';
import { signOut } from '../../lib/auth-client';

type UserRole = 'admin' | 'seller' | 'buyer';

interface NavUser {
  name: string;
  email: string;
  role: UserRole;
}

interface ProfileResponse {
  success?: boolean;
  message?: string;
  data?: {
    user?: {
      name?: string;
      email?: string;
      role?: string;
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

export default function SiteHeader() {
  const router = useRouter();
  const { itemCount } = useCart();

  const [user, setUser] = useState<NavUser | null>(null);
  const [accountChecked, setAccountChecked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let activeController: AbortController | null = null;

    async function loadUser() {
      activeController?.abort();

      const controller = new AbortController();
      activeController = controller;

      setAccountChecked(false);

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

        if (!response.ok) {
          setUser(null);
          return;
        }

        const payload = (await response.json()) as ProfileResponse;
        const profile = payload.data?.user;

        if (!profile || !isUserRole(profile.role)) {
          setUser(null);
          return;
        }

        setUser({
          name: profile.name || 'PixelMart User',
          email: profile.email || '',
          role: profile.role,
        });
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setAccountChecked(true);
        }
      }
    }

    void loadUser();

    function handleAuthChanged() {
      void loadUser();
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

      activeController?.abort();
    };
  }, []);

  async function handleLogout() {
    try {
      setLoggingOut(true);

      const result = await signOut();

      if (result.error) {
        throw new Error(result.error.message || 'Logout failed.');
      }

      setUser(null);
      setMenuOpen(false);

      // Refresh the shared Cart and account state after logout.
      window.dispatchEvent(new Event('pixelmart:auth-changed'));

      toast.success('You have signed out successfully.');

      router.replace('/');
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Unable to log out. Please try again.',
      );
    } finally {
      setLoggingOut(false);
    }
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  const navigationLinks = [
    { label: 'Home', href: '/' },
    { label: 'Explore Products', href: '/products' },
    {
      label: 'Become a Seller',
      href: '/become-a-seller',
    },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
      <div className="hidden border-b border-slate-100 bg-[#101b32] text-white sm:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-2 text-[11px]">
          <p className="text-slate-300">
            Discover exceptional digital assets. Create without limits.
          </p>

          <p className="font-medium text-teal-300">
            Built for creators. Designed for discovery.
          </p>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3"
          onClick={closeMenu}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400 text-xl font-black text-[#101b32] shadow-sm">
            P
          </span>

          <span className="text-xl font-extrabold tracking-tight text-[#101b32] sm:text-2xl">
            PixelMart<span className="text-teal-500">.</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-7 lg:flex">
          {navigationLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-slate-600 transition hover:text-teal-700"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Account Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {/* Shopping Cart */}
          <Link
            href="/cart"
            aria-label="Open shopping cart"
            className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50"
          >
            <span aria-hidden="true">🛒</span>
            <span>Cart</span>

            {user?.role === 'buyer' && itemCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-500 px-1.5 text-[10px] font-extrabold text-[#101b32]">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>

          {!accountChecked ? (
            <div className="h-9 w-32 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <>
              <div className="mr-1 hidden text-right xl:block">
                <p className="text-xs font-semibold text-slate-800">
                  {user.name}
                </p>

                <p className="text-[10px] capitalize text-slate-400">
                  {user.role} account
                </p>
              </div>

              <Link
                href="/profile"
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50"
              >
                Profile
              </Link>

              <Link
                href={dashboardRoutes[user.role]}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50"
              >
                Dashboard
              </Link>

              {user.role === 'buyer' && (
                <Link
                  href="/dashboard/buyer/orders"
                  className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  My Orders
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-xl bg-[#101b32] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
              >
                {loggingOut ? 'Signing out...' : 'Logout'}
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:text-teal-700"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="rounded-xl bg-[#101b32] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Create Account
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-xl text-slate-700 lg:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? '×' : '☰'}
        </button>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-5 lg:hidden">
          <nav className="flex flex-col gap-1">
            {navigationLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={closeMenu}
                className="rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-teal-50 hover:text-teal-700"
              >
                {link.label}
              </Link>
            ))}

            <Link
              href="/cart"
              onClick={closeMenu}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold text-[#101b32] transition hover:bg-teal-50 hover:text-teal-700"
            >
              <span>Shopping Cart</span>

              {user?.role === 'buyer' && itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-500 px-1.5 text-[10px] font-extrabold text-[#101b32]">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Link>
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {!accountChecked ? (
              <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
            ) : user ? (
              <div className="space-y-3">
                <div className="px-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {user.name}
                  </p>
                  <p className="text-xs capitalize text-slate-500">
                    {user.role}
                  </p>
                </div>

                <Link
                  href="/profile"
                  onClick={closeMenu}
                  className="block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-[#101b32]"
                >
                  My Profile
                </Link>

                <Link
                  href={dashboardRoutes[user.role]}
                  onClick={closeMenu}
                  className="block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-[#101b32]"
                >
                  Open Dashboard
                </Link>

                {user.role === 'buyer' && (
                  <Link
                    href="/dashboard/buyer/orders"
                    onClick={closeMenu}
                    className="block rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-center text-sm font-semibold text-teal-800"
                  >
                    My Orders
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="w-full rounded-xl bg-[#101b32] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {loggingOut ? 'Signing out...' : 'Logout'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700"
                >
                  Login
                </Link>

                <Link
                  href="/register"
                  onClick={closeMenu}
                  className="rounded-xl bg-[#101b32] px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

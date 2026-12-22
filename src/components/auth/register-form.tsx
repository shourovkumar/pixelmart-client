'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import { signUp } from '../../lib/auth-client';
import AuthShell from './auth-shell';

type Notice = {
  type: 'success' | 'error';
  message: string;
} | null;

export default function RegisterForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [image, setImage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  function validateForm(): boolean {
    if (name.trim().length < 2) {
      setNotice({
        type: 'error',
        message: 'Please enter your full name.',
      });
      return false;
    }

    if (!email.trim()) {
      setNotice({
        type: 'error',
        message: 'Email address is required.',
      });
      return false;
    }

    if (password.length < 6) {
      setNotice({
        type: 'error',
        message: 'Password must contain at least 6 characters.',
      });
      return false;
    }

    if (!/[A-Z]/.test(password)) {
      setNotice({
        type: 'error',
        message: 'Password must contain at least one uppercase letter.',
      });
      return false;
    }

    if (!/[a-z]/.test(password)) {
      setNotice({
        type: 'error',
        message: 'Password must contain at least one lowercase letter.',
      });
      return false;
    }

    if (password !== confirmPassword) {
      setNotice({
        type: 'error',
        message: 'Passwords do not match.',
      });
      return false;
    }

    if (image.trim()) {
      try {
        const imageUrl = new URL(image.trim());

        if (!['http:', 'https:'].includes(imageUrl.protocol)) {
          throw new Error('Invalid image URL.');
        }
      } catch {
        setNotice({
          type: 'error',
          message: 'Please enter a valid profile image URL.',
        });
        return false;
      }
    }

    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: image.trim() || undefined,
      });

      if (result.error) {
        setNotice({
          type: 'error',
          message: result.error.message || 'Registration failed.',
        });
        return;
      }

      setRegistered(true);

      setNotice({
        type: 'success',
        message: 'Your PixelMart account has been created successfully.',
      });
    } catch (error) {
      setNotice({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 disabled:bg-slate-50';

  return (
    <AuthShell
      eyebrow="Join the marketplace"
      title="Create your account"
      description="Join PixelMart to discover digital products or grow your creative business."
      footerText="Already have an account?"
      footerLinkText="Sign in"
      footerHref="/login"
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

      {registered ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
            ✓
          </div>

          <h2 className="mt-5 text-xl font-bold text-slate-900">
            Welcome to PixelMart!
          </h2>

          <p className="mt-2 text-sm leading-7 text-slate-600">
            Your account is ready. You can now continue to the marketplace.
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#101b32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            Continue to PixelMart
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label htmlFor="name" className="text-sm font-semibold text-slate-700">
              Full name <span className="text-red-500">*</span>
            </label>

            <input
              id="name"
              type="text"
              autoComplete="name"
              placeholder="Enter your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
              required
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="email" className="text-sm font-semibold text-slate-700">
              Email address <span className="text-red-500">*</span>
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
            <label htmlFor="image" className="text-sm font-semibold text-slate-700">
              Profile image URL <span className="text-slate-400 font-normal">(Optional)</span>
            </label>

            <input
              id="image"
              type="url"
              placeholder="https://example.com/profile.jpg"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              className={inputClass}
              disabled={loading}
            />

            <p className="mt-1.5 text-xs text-slate-400">
              You can also add your profile image later.
            </p>
          </div>

          <div>
            <label htmlFor="password" className="text-sm font-semibold text-slate-700">
              Password <span className="text-red-500">*</span>
            </label>

            <div className="relative mt-2">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a strong password"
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

            <p className="mt-2 text-xs leading-5 text-slate-400">
              At least 6 characters, with one uppercase and one lowercase letter.
            </p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="text-sm font-semibold text-slate-700"
            >
              Confirm password <span className="text-red-500">*</span>
            </label>

            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              placeholder="Enter your password again"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={inputClass}
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-[#101b32] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Creating your account...' : 'Create Account'}
          </button>

          <p className="pt-2 text-center text-xs leading-6 text-slate-400">
            By creating an account, you agree to our{' '}
            <Link href="/terms" className="font-medium text-teal-700">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy-policy" className="font-medium text-teal-700">
              Privacy Policy
            </Link>.
          </p>

        </form>
      )}
    </AuthShell>
  );
}

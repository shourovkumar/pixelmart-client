'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { authClient } from '../../lib/auth-client';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

type UserRole = 'admin' | 'seller' | 'buyer';

interface ProfileUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role: UserRole;
  accountStatus: 'active' | 'blocked';
  phone?: string | null;
  bio?: string | null;
}

interface ProfileResponse {
  success?: boolean;
  message?: string;
  data?: {
    user?: ProfileUser;
  };
}

type PageStatus = 'loading' | 'ready' | 'error';

const dashboardRoutes: Record<UserRole, string> = {
  admin: '/dashboard/admin',
  seller: '/dashboard/seller',
  buyer: '/dashboard/buyer',
};

const inputClass =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101b32] outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 disabled:bg-slate-50';

function isValidRole(value: unknown): value is UserRole {
  return value === 'admin' || value === 'seller' || value === 'buyer';
}

function validateProfile(
  name: string,
  image: string,
  phone: string,
  bio: string,
): string | null {
  if (name.trim().length < 2 || name.trim().length > 100) {
    return 'Name must contain between 2 and 100 characters.';
  }

  if (image.trim()) {
    try {
      const url = new URL(image.trim());

      if (!['http:', 'https:'].includes(url.protocol)) {
        return 'Profile image must use HTTP or HTTPS.';
      }
    } catch {
      return 'Please enter a valid profile image URL.';
    }
  }

  const normalizedPhone = phone.trim();

  if (normalizedPhone) {
    const digits = normalizedPhone.replace(/\D/g, '');

    if (
      !/^\+?[0-9\s().-]+$/.test(normalizedPhone) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      return 'Please enter a valid phone number.';
    }
  }

  if (bio.length > 500) {
    return 'Bio cannot exceed 500 characters.';
  }

  return null;
}

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<ProfileUser | null>(null);

  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');

  const [status, setStatus] = useState<PageStatus>('loading');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      setStatus('loading');
      setError('');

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

        const payload = (await response
          .json()
          .catch(() => null)) as ProfileResponse | null;

        if (response.status === 401) {
          router.replace(
            '/login?callbackURL=%2Fprofile',
          );
          return;
        }

        if (response.status === 403) {
          throw new Error(
            payload?.message || 'Your account cannot access this profile.',
          );
        }

        const user = payload?.data?.user;

        if (
          !response.ok ||
          !payload?.success ||
          !user ||
          !isValidRole(user.role)
        ) {
          throw new Error(
            payload?.message || 'Unable to load your profile.',
          );
        }

        setProfile(user);
        setName(user.name || '');
        setImage(user.image || '');
        setPhone(user.phone || '');
        setBio(user.bio || '');
        setPreviewFailed(false);
        setStatus('ready');
      } catch (caughtError) {
        if (
          caughtError instanceof Error &&
          caughtError.name === 'AbortError'
        ) {
          return;
        }

        setError(
          caughtError instanceof Error
            ? caughtError.message
            : 'Something went wrong while loading your profile.',
        );
        setStatus('error');
      }
    }

    void loadProfile();

    return () => controller.abort();
  }, [router]);

  function handleReset() {
    if (!profile) return;

    setName(profile.name || '');
    setImage(profile.image || '');
    setPhone(profile.phone || '');
    setBio(profile.bio || '');
    setPreviewFailed(false);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile || saving) return;

    const validationError = validateProfile(
      name,
      image,
      phone,
      bio,
    );

    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      setSaving(true);

      const result = await authClient.updateUser({
        name: name.trim(),
        image: image.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      });

      if (result.error) {
        throw new Error(
          result.error.message || 'Unable to update your profile.',
        );
      }

      const updatedProfile: ProfileUser = {
        ...profile,
        name: name.trim(),
        image: image.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
      };

      setProfile(updatedProfile);

      // Refresh account information displayed in the site header.
      window.dispatchEvent(new Event('pixelmart:auth-changed'));

      toast.success('Your profile has been updated successfully.');
    } catch (caughtError) {
      toast.error(
        caughtError instanceof Error
          ? caughtError.message
          : 'Unable to save your profile. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  if (status === 'loading') {
    return (
      <main className="min-h-[70vh] bg-[#f7f9fc] px-4 py-12">
        <div className="mx-auto max-w-5xl animate-pulse">
          <div className="h-8 w-56 rounded bg-slate-200" />
          <div className="mt-8 h-64 rounded-3xl bg-white" />
        </div>
      </main>
    );
  }

  if (status === 'error' || !profile) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f7f9fc] px-4 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-2xl font-bold text-rose-600">
            !
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-[#101b32]">
            Unable to Open Profile
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            {error || 'Your profile information is unavailable.'}
          </p>

          <button
            type="button"
            onClick={() => router.refresh()}
            className="mt-6 rounded-xl bg-[#101b32] px-6 py-3 text-sm font-bold text-white hover:bg-teal-800"
          >
            Try Again
          </button>
        </section>
      </main>
    );
  }

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const previewUrl = (() => {
    if (!image.trim()) return '';

    try {
      const parsed = new URL(image.trim());

      return ['http:', 'https:'].includes(parsed.protocol)
        ? parsed.toString()
        : '';
    } catch {
      return '';
    }
  })();

  return (
    <main className="min-h-[70vh] bg-[#f7f9fc] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href={dashboardRoutes[profile.role]}
          className="text-sm font-semibold text-teal-700 transition hover:text-teal-900"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Account Settings
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#101b32] sm:text-4xl">
            My Profile
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Manage your personal information and how your account appears
            across PixelMart.
          </p>
        </div>

        <div className="mt-8 grid gap-7 lg:grid-cols-[0.75fr_1.25fr]">
          <aside className="space-y-5">
            <section className="rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
              <div className="mx-auto flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl bg-teal-50 text-3xl font-extrabold text-teal-800">
                {previewUrl && !previewFailed ? (
                  <Image
                    src={previewUrl}
                    alt={`${name || profile.name}'s profile`}
                    width={96}
                    height={96}
                    unoptimized
                    onError={() => setPreviewFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials || 'P'
                )}
              </div>

              <h2 className="mt-5 text-xl font-extrabold text-[#101b32]">
                {name || profile.name}
              </h2>

              <p className="mt-1 break-all text-sm text-slate-500">
                {profile.email}
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold capitalize text-teal-800">
                  {profile.role}
                </span>

                <span
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold capitalize ${
                    profile.accountStatus === 'active'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-rose-200 bg-rose-50 text-rose-700'
                  }`}
                >
                  {profile.accountStatus}
                </span>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="font-bold text-[#101b32]">
                Account Security
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-500">
                Your email, account role and account status are protected.
                They cannot be changed from this profile form.
              </p>
            </section>
          </aside>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div>
              <h2 className="text-xl font-extrabold text-[#101b32]">
                Personal Information
              </h2>

              <p className="mt-2 text-sm leading-7 text-slate-500">
                Update the information you want to share with PixelMart.
              </p>
            </div>

            <form onSubmit={handleSave} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="profile-name"
                  className="text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                  disabled={saving}
                  className={inputClass}
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="text-sm font-semibold text-slate-700"
                >
                  Email Address
                </label>

                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  className={`${inputClass} cursor-not-allowed bg-slate-50 text-slate-500`}
                />

                <p className="mt-2 text-xs text-slate-400">
                  Email changes are not enabled.
                </p>
              </div>

              <div>
                <label
                  htmlFor="profile-image"
                  className="text-sm font-semibold text-slate-700"
                >
                  Profile Image URL
                </label>

                <input
                  id="profile-image"
                  type="url"
                  value={image}
                  onChange={(event) => {
                    setImage(event.target.value);
                    setPreviewFailed(false);
                  }}
                  disabled={saving}
                  className={inputClass}
                  placeholder="https://example.com/profile.jpg"
                />

                <p className="mt-2 text-xs text-slate-400">
                  Use a direct HTTP or HTTPS image URL.
                </p>
              </div>

              <div>
                <label
                  htmlFor="profile-phone"
                  className="text-sm font-semibold text-slate-700"
                >
                  Phone Number
                </label>

                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={25}
                  disabled={saving}
                  className={inputClass}
                  placeholder="+880 1XXXXXXXXX"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="profile-bio"
                    className="text-sm font-semibold text-slate-700"
                  >
                    About You
                  </label>

                  <span className="text-xs text-slate-400">
                    {bio.length}/500
                  </span>
                </div>

                <textarea
                  id="profile-bio"
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                  maxLength={500}
                  rows={5}
                  disabled={saving}
                  className={`${inputClass} resize-y`}
                  placeholder="Tell us a little about yourself..."
                />
              </div>

              <div className="grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3.5 text-sm font-bold text-[#101b32] transition hover:border-teal-300 hover:bg-teal-50 disabled:opacity-50"
                >
                  Reset Changes
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#101b32] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Saving Profile...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

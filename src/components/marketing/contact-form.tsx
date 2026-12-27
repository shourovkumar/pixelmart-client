'use client';

import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

interface ContactFormProps {
  supportEmail: string;
}

const fieldClassName =
  'mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101b32] outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10';

export default function ContactForm({ supportEmail }: ContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General question');
  const [message, setMessage] = useState('');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!supportEmail) {
      toast.error('PixelMart support email has not been configured yet.');
      return;
    }

    const subject = `PixelMart Support: ${topic}`;

    const body = [
      `Name: ${name}`,
      `Reply email: ${email}`,
      `Topic: ${topic}`,
      '',
      'Message:',
      message,
    ].join('\n');

    const mailtoUrl =
      `mailto:${encodeURIComponent(supportEmail)}` +
      `?subject=${encodeURIComponent(subject)}` +
      `&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoUrl;

    toast.info('Your email app should open with your message prepared.');
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          Send a message
        </p>

        <h2 className="mt-3 text-2xl font-extrabold text-[#101b32]">
          How can we help?
        </h2>

        <p className="mt-3 text-sm leading-7 text-slate-600">
          Complete the form and your default email application will open with
          the message ready to review and send.
        </p>
      </div>

      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-700">
          Your name

          <input
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Enter your name"
            className={fieldClassName}
          />
        </label>

        <label className="block text-sm font-semibold text-slate-700">
          Reply email

          <input
            required
            type="email"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={fieldClassName}
          />
        </label>
      </div>

      <label className="mt-5 block text-sm font-semibold text-slate-700">
        What is this about?

        <select
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          className={fieldClassName}
        >
          <option>General question</option>
          <option>Order or payment</option>
          <option>Seller application</option>
          <option>Product or download</option>
          <option>Report a problem</option>
        </select>
      </label>

      <label className="mt-5 block text-sm font-semibold text-slate-700">
        Message

        <textarea
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Tell us how we can help..."
          className={`${fieldClassName} resize-y`}
        />
      </label>

      {!supportEmail ? (
        <div
          role="status"
          className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900"
        >
          Email support is not configured yet. Add
          {' '}<code className="font-bold">NEXT_PUBLIC_SUPPORT_EMAIL</code>
          {' '}to your client environment configuration to enable this form.
        </div>
      ) : null}

      <button
        type="submit"
        disabled={!supportEmail}
        className="mt-6 w-full rounded-xl bg-[#101b32] px-6 py-4 text-sm font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Open Email App
      </button>

      <p className="mt-4 text-xs leading-6 text-slate-400">
        Your message is not submitted automatically. Review it in your email
        application and send it when ready.
      </p>
    </form>
  );
}

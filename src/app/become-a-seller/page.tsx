import type { Metadata } from 'next';

import SellerApplicationForm from '../../components/seller/seller-application-form';

export const metadata: Metadata = {
  title: 'Become a Seller',
  description: 'Apply to become a PixelMart seller and start building your digital product store.',
};

export default function BecomeSellerPage() {
  return (
    <section className="flex-1 bg-[#f4f6fa] px-4 py-14 sm:px-6 lg:py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-9 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
            Grow with PixelMart
          </p>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#101b32] sm:text-4xl lg:text-5xl">
            Turn your creativity into a digital business.
          </h1>

          <p className="mt-5 text-sm leading-8 text-slate-600 sm:text-base">
            Join a marketplace built for independent creators. Submit your store information, get
            reviewed by our team, and start selling approved digital products after your application
            is accepted.
          </p>
        </div>

        <SellerApplicationForm />
      </div>
    </section>
  );
}

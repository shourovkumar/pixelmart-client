import Link from 'next/link';

const footerGroups = [
  {
    title: 'Marketplace',
    links: [
      { label: 'Explore Products', href: '/products' },
      { label: 'Become a Seller', href: '/#become-a-creator' },
      { label: 'How It Works', href: '/#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About PixelMart', href: '/#why-pixelmart' },
      { label: 'Contact', href: 'mailto:' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '/privacy-policy' },
      { label: 'Terms & Conditions', href: '/terms' },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="bg-[#101b32] text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400 text-xl font-black text-[#101b32]">
                P
              </span>

              <span className="text-2xl font-extrabold">
                PixelMart<span className="text-teal-400">.</span>
              </span>
            </Link>

            <p className="mt-6 max-w-sm text-sm leading-7 text-slate-400">
              A creative marketplace for discovering and sharing digital resources. Find the right
              assets for your next great idea.
            </p>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-teal-300">
              <span className="h-2 w-2 rounded-full bg-teal-400" />A marketplace built for creators
            </div>
          </div>

          {/* Footer Links */}
          {footerGroups.map(group => (
            <div key={group.title}>
              <h3 className="text-sm font-bold text-white">{group.title}</h3>

              <ul className="mt-6 space-y-4">
                {group.links.map(link => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-400 transition hover:text-teal-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">© 2026 PixelMart. All rights reserved.</p>

          <p className="text-xs text-slate-500">Designed for creators. Made for discovery.</p>
        </div>
      </div>
    </footer>
  );
}

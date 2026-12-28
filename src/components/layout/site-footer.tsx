import Link from 'next/link';

const footerGroups = [
  {
    title: 'Marketplace',
    links: [
      { label: 'Explore Products', href: '/products' },
      { label: 'Become a Seller', href: '/become-a-seller' },
      { label: 'How It Works', href: '/#how-it-works' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About PixelMart', href: '/about' },
      { label: 'Contact', href: '/contact' },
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
              A creative marketplace for discovering and sharing digital
              resources. Find the right assets for your next great idea.
            </p>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-teal-300">
              <span className="h-2 w-2 rounded-full bg-teal-400" />
              A marketplace built for creators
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

        {/* Copyright and Creator Credit */}
        <div className="mt-14 flex flex-col justify-between gap-5 border-t border-white/10 pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-slate-500">
            © 2026 PixelMart. All rights reserved.
          </p>

          <div className="flex flex-col gap-2 sm:items-end">
            <p className="text-xs text-slate-500">
              Designed for creators. Made for discovery.
            </p>

            <p className="inline-flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
              Created by

              <a
                href="https://www.linkedin.com/in/shourovkumar/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Shourov Kumar on LinkedIn"
                className="group inline-flex items-center gap-1.5 font-semibold text-slate-300 transition hover:text-[#60a5fa] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                <span>Shourov Kumar</span>

                {/* LinkedIn icon */}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5 text-[#0A66C2] transition group-hover:text-[#60a5fa]"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.35V9h3.414v1.561h.049c.476-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124ZM7.119 20.452H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
                </svg>
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';

import './globals.css';

import PublicSiteShell from '../components/layout/public-site-shell';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'PixelMart | Digital Products Marketplace',
    template: '%s | PixelMart',
  },
  description:
    'Discover premium website templates, UI kits, source code, illustrations, e-books and other creative digital products on PixelMart.',
  applicationName: 'PixelMart',
  keywords: [
    'PixelMart',
    'Digital Marketplace',
    'Website Templates',
    'UI Kits',
    'Source Code',
    'Digital Products',
    'Creative Assets',
  ],
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <PublicSiteShell>{children}</PublicSiteShell>

        <Toaster
          position="top-right"
          richColors
          closeButton
          duration={4000}
          expand={false}
        />
      </body>
    </html>
  );
}

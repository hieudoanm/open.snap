import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import { BASE } from '@/lib/paths';
import './globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('open-snap-theme');if(!t){t='open-snap-light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

const inter = Inter({ subsets: ['latin'] });

const GITHUB = 'https://github.com/hieudoanm/open.snap';

const DESCRIPTION =
  'Open Snap — a Chromium extension for visible and full-page screenshots, plus visible-tab and full-page scan videos. No remote code, no analytics, works offline.';

export const metadata: Metadata = {
  metadataBase: new URL('https://hieudoanm.github.io/open.snap/'),
  title: {
    default: 'Open Snap — screenshots & tab videos',
    template: '%s — Open Snap',
  },
  description: DESCRIPTION,
  keywords: [
    'screenshot extension',
    'full page screenshot',
    'screen recorder',
    'chromium extension',
    'open source',
  ],
  authors: [{ name: 'Hieu Doan', url: 'https://hieudoanm.github.io' }],
  category: 'utilities',
  openGraph: {
    siteName: 'Open Snap',
    type: 'website',
    title: 'Open Snap — screenshots & tab videos',
    description: DESCRIPTION,
    url: 'https://hieudoanm.github.io/open.snap/',
    images: [`${BASE}/og.png`],
  },
  twitter: { card: 'summary_large_image', images: [`${BASE}/og.png`] },
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: 'any' },
      { url: `${BASE}/favicon.svg`, type: 'image/svg+xml' },
    ],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Open Snap',
  applicationCategory: 'BrowserApplication',
  operatingSystem: 'Chromium',
  description: DESCRIPTION,
  codeRepository: GITHUB,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
};

const RootLayout: FC<{ children: ReactNode }> = ({ children }) => (
  <html lang="en" data-theme="open-snap-light" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
    </head>
    <body className={inter.className}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {children}
    </body>
  </html>
);

export default RootLayout;

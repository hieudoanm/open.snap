import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import Footer from '@/components/molecules/Footer';
import Navbar from '@/components/molecules/Navbar';
import './globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('open-snap-theme');if(!t){t='open-snap-light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

const inter = Inter({ subsets: ['latin'] });

const GITHUB = 'https://github.com/hieudoanm/open.snap';
const BASE = process.env.NODE_ENV === 'production' ? '/open.snap' : '';
const LOGO = `${BASE}/logo.svg`;

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Install', href: '#install' },
  { label: 'Downloads', href: '/downloads/' },
];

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
  authors: [
    { name: 'hieudoan', url: 'https://github.com/hieudoanm/open.snap' },
  ],
  category: 'utilities',
  openGraph: {
    siteName: 'Open Snap',
    type: 'website',
    title: 'Open Snap — screenshots & tab videos',
    description: DESCRIPTION,
    url: 'https://hieudoanm.github.io/open.snap/',
    images: ['/og.png'],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: 'any' },
      { url: `${BASE}/favicon.svg`, type: 'image/svg+xml' },
    ],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'Open Snap',
      url: 'https://hieudoanm.github.io/open.snap/',
      description: DESCRIPTION,
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Open Snap',
      applicationCategory: 'BrowserApplication',
      operatingSystem: 'Chromium',
      description: DESCRIPTION,
      url: 'https://hieudoanm.github.io/open.snap/',
      codeRepository: GITHUB,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  ],
};

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: FC<RootLayoutProps> = ({ children }) => (
  <html
    lang="en"
    data-theme="open-snap-light"
    suppressHydrationWarning
    className={`scroll-smooth antialiased motion-reduce:scroll-auto ${inter.className}`}>
    <body className="bg-base-100 text-base-content m-0 leading-relaxed">
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <Navbar
        name="Open Snap"
        logoSrc={LOGO}
        links={NAV_LINKS}
        githubUrl={GITHUB}
      />
      {children}
      <Footer
        name="Open Snap"
        tagline="Chromium capture extension · MIT licensed"
        githubUrl={GITHUB}
      />
    </body>
  </html>
);

export default RootLayout;

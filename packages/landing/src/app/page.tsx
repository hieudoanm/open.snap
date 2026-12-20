import type { Metadata } from 'next';
import { Features, HowItWorks, PrivacyNote, SiteFooter, SiteHeader } from '@/components/marketing';

export const metadata: Metadata = {
  description:
    'Open Snap — a Chromium extension for visible and full-page screenshots, plus visible-tab and full-page scan videos. Free and open source.',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <div className="bg-base-200 text-base-content flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 pt-20 pb-10 text-center">
          <p className="text-primary text-sm font-medium tracking-wide uppercase">
            Chromium extension · Manifest V3
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            Snap any page. Record any tab.
          </h1>
          <p className="text-base-content/70 mx-auto mt-4 max-w-2xl text-lg">
            Visible and full-page screenshots, plus WebM videos of the visible
            tab or an automatic full-page scan — all from one small popup.
          </p>
        </section>
        <Features />
        <HowItWorks />
        <PrivacyNote />
      </main>
      <SiteFooter />
    </div>
  );
}

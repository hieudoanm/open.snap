import type { Metadata, NextPage } from 'next';
import type { FC } from 'react';
import CTA from '@/components/molecules/CTA';
import Features, { type Feature } from '@/components/molecules/Features';
import Hero from '@/components/molecules/Hero';
import SectionHead from '@/components/molecules/SectionHead';
import Terminal from '@/components/molecules/Terminal';
import {
  PiCamera,
  PiFilmStrip,
  PiImage,
  PiLockKey,
  PiMouseScroll,
  PiSpeakerHigh,
} from 'react-icons/pi';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const FEATURES: Feature[] = [
  {
    icon: PiCamera,
    title: 'Visible-part screenshots',
    body: 'Capture exactly what is on screen in the current tab as a PNG or JPEG — one click, straight to Downloads.',
  },
  {
    icon: PiImage,
    title: 'Full-page screenshots',
    body: 'Open Snap scrolls through the page, captures viewport tiles, and stitches them into a single image — with an optional pre-scroll pass to load lazy content.',
  },
  {
    icon: PiFilmStrip,
    title: 'Visible-tab videos',
    body: 'Record the current tab as WebM until you press stop — including the tab’s audio, which stays audible while recording.',
  },
  {
    icon: PiMouseScroll,
    title: 'Full-page scan videos',
    body: 'Record the tab while Open Snap automatically scans down the full page at an adjustable speed, then stops and saves the video.',
  },
  {
    icon: PiSpeakerHigh,
    title: 'Private by design',
    body: 'No remote code, no analytics, no telemetry. Captures never leave your machine — files land in Downloads/open-snap/.',
  },
  {
    icon: PiLockKey,
    title: 'Minimal permissions',
    body: 'activeTab plus an explicit click — no broad host permissions, no reading of pages you did not ask to capture.',
  },
];

const STEPS = [
  {
    title: 'Click the toolbar icon',
    body: 'Click the toolbar action and Open Snap mounts a floating in-page widget with four capture actions: visible or entire page, picture or video.',
    snippet: 'Pictures: visible part · entire page',
  },
  {
    title: 'Open Snap drives the page',
    body: 'For full-page captures the extension scrolls the page itself, hides sticky headers after the first tile, warms lazy images, and restores everything when done.',
    snippet: 'Videos: visible tab · automatic scan',
  },
  {
    title: 'Files land in Downloads',
    body: 'Images are stitched on an offscreen canvas; videos are recorded with MediaRecorder. Everything is saved below Downloads/open-snap/ automatically.',
    snippet: 'Downloads/open-snap/open-snap-….png',
  },
];

const INSTALL_LINES = [
  '$ gh release download latest \\',
  '    --repo hieudoanm/open.snap \\',
  '    --pattern "open-snap-chromium.zip"',
  '$ unzip open-snap-chromium.zip -d open-snap',
  '# chrome://extensions → Developer mode → Load unpacked → open-snap/',
];

const PopupMock: FC = () => (
  <div className="card border-base-300 bg-base-100 mx-auto w-full max-w-sm border shadow-xl">
    <div className="border-base-300 flex items-center gap-3 border-b px-5 py-4">
      <div className="bg-primary/10 text-primary flex h-9 w-9 items-center justify-center rounded-lg">
        <PiCamera className="h-5 w-5" />
      </div>
      <div>
        <p className="text-base-content m-0 text-sm font-bold">Open Snap</p>
        <p className="text-base-content/50 m-0 text-xs">
          Page captures and tab recordings
        </p>
      </div>
    </div>
    <div className="px-5 py-4">
      <p className="text-base-content/50 m-0 mb-2 text-xs font-semibold tracking-wide uppercase">
        Pictures · PNG or JPEG
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div className="border-primary bg-primary/10 rounded-lg border px-3 py-2">
          <p className="text-primary m-0 text-xs font-bold">Visible part</p>
          <p className="text-base-content/50 m-0 text-[11px]">
            Capture what is on screen
          </p>
        </div>
        <div className="border-base-300 rounded-lg border px-3 py-2">
          <p className="text-base-content m-0 text-xs font-bold">Entire page</p>
          <p className="text-base-content/50 m-0 text-[11px]">
            Scroll, stitch, and save
          </p>
        </div>
      </div>
      <p className="text-base-content/50 m-0 mt-4 mb-2 text-xs font-semibold tracking-wide uppercase">
        Videos · WebM with tab audio
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div className="border-base-300 rounded-lg border px-3 py-2">
          <p className="text-base-content m-0 text-xs font-bold">
            Visible part
          </p>
          <p className="text-base-content/50 m-0 text-[11px]">
            Record until stopped
          </p>
        </div>
        <div className="border-base-300 rounded-lg border px-3 py-2">
          <p className="text-base-content m-0 text-xs font-bold">Entire page</p>
          <p className="text-base-content/50 m-0 text-[11px]">
            Automatic page scan
          </p>
        </div>
      </div>
    </div>
    <div className="border-base-300 flex items-center gap-2 border-t px-5 py-3">
      <span className="bg-success h-2 w-2 rounded-full" />
      <span className="text-base-content/60 text-xs">Ready</span>
    </div>
  </div>
);

const StepCard: FC<{ step: (typeof STEPS)[number]; index: number }> = ({
  step,
  index,
}) => (
  <article className="card border-base-300 bg-base-100 rounded-2xl border p-6">
    <span className="text-accent mb-2 block font-mono text-sm font-semibold">
      {String(index + 1).padStart(2, '0')}
    </span>
    <h3 className="text-base-content m-0 mb-2 text-lg font-bold">
      {step.title}
    </h3>
    <p className="text-base-content/60 text-sm">{step.body}</p>
    <code className="border-base-300 bg-base-200 text-base-content/60 mt-4 block overflow-x-auto rounded-lg border px-3 py-2 font-mono text-xs">
      {step.snippet}
    </code>
  </article>
);

const HomePage: NextPage = () => (
  <main>
    <Hero
      title="Snap any page. Record any tab."
      description="A small Chromium extension for visible and full-page screenshots, plus WebM videos of the visible tab or an automatic full-page scan — all from one floating widget."
      primary={{ label: 'Get started', href: '#install' }}
      secondary={{ label: 'Downloads', href: '/downloads/' }}
      stats={[
        { value: '4', label: 'capture modes' },
        { value: 'MV3', label: 'manifest v3' },
        { value: '0', label: 'data leaves your browser' },
      ]}>
      <PopupMock />
    </Hero>

    <Features
      title="Features"
      description="Pictures and videos of any page — captured locally, saved automatically."
      features={FEATURES}
    />

    <section id="how-it-works" className="bg-base-200 py-20">
      <div className="mx-auto w-full max-w-6xl px-5">
        <SectionHead
          title="How it works"
          description="The browser can only see visible pixels — Open Snap scrolls and stitches the rest."
        />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <StepCard key={step.title} step={step} index={i} />
          ))}
        </div>
      </div>
    </section>

    <section id="install" className="py-20">
      <div className="mx-auto w-full max-w-3xl px-5">
        <SectionHead
          title="Get started"
          description="Grab the zip from the latest GitHub release and load it unpacked — no store review wait, no account."
        />
        <Terminal lines={INSTALL_LINES} />
        <p className="text-base-content/60 mt-6 text-center text-sm">
          Requires Chromium 116 or newer — Chrome, Edge, Brave, Arc. Or build
          from source with{' '}
          <code className="bg-base-300 rounded px-1.5 py-0.5 font-mono text-xs">
            pnpm install && pnpm build
          </code>{' '}
          — see the{' '}
          <a
            href="https://github.com/hieudoanm/open.snap#readme"
            target="_blank"
            rel="noreferrer"
            className="text-primary font-semibold">
            README
          </a>{' '}
          for details.
        </p>
      </div>
    </section>

    <CTA
      title="Ready to snap?"
      description="One click turns any page into a screenshot or a video scan."
      primary={{ label: 'Download', href: '/downloads/' }}
      secondary={{
        label: 'View on GitHub',
        href: 'https://github.com/hieudoanm/open.snap',
        external: true,
      }}
    />
  </main>
);

export default HomePage;

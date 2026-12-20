import type { FC, ReactNode } from "react";
import Link from "next/link";
import {
  PiArrowSquareOut,
  PiCamera,
  PiFilmStrip,
  PiGithubLogo,
  PiImage,
  PiMonitorPlay,
  PiShieldCheck,
  PiStack,
} from "react-icons/pi";

const GITHUB = "https://github.com/hieudoanm/open.snap";

export const SiteHeader: FC = () => (
  <header className="border-base-300 bg-base-100/80 sticky top-0 z-10 border-b backdrop-blur">
    <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
      <Link href="/" className="flex items-center gap-2 font-semibold">
        <PiCamera className="text-primary size-5" aria-hidden />
        Open Snap
      </Link>
      <nav className="flex items-center gap-5 text-sm">
        <a href="#features" className="link link-hover hidden sm:inline">
          Features
        </a>
        <a href="#how" className="link link-hover hidden sm:inline">
          How it works
        </a>
        <Link href="/downloads" className="btn btn-primary btn-sm">
          Download
        </Link>
      </nav>
    </div>
  </header>
);

export const SiteFooter: FC = () => (
  <footer className="border-base-300 mt-20 border-t">
    <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-base-content/60 sm:flex-row">
      <span>Open Snap — MIT licensed.</span>
      <a
        href={GITHUB}
        target="_blank"
        rel="noreferrer"
        className="link link-hover inline-flex items-center gap-1.5"
      >
        <PiGithubLogo aria-hidden />
        github.com/hieudoanm/open.snap
      </a>
    </div>
  </footer>
);

interface Feature {
  icon: FC<{ className?: string }>;
  title: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    icon: PiCamera,
    title: "Visible screenshot",
    body: "Capture exactly what is on screen — the viewport, not the page source. PNG or JPEG with a quality slider.",
  },
  {
    icon: PiImage,
    title: "Full-page screenshot",
    body: "Scroll, stitch and save the entire page as one tall image. Optionally pre-scrolls to trigger lazy-loaded images first.",
  },
  {
    icon: PiFilmStrip,
    title: "Tab video",
    body: "Record the visible tab as WebM with tab audio until you stop — for demos, bugs and walkthroughs.",
  },
  {
    icon: PiMonitorPlay,
    title: "Full-page scan video",
    body: "An automatic vertical scan that records the whole page top to bottom, no manual scrolling required.",
  },
];

export const Features: FC = () => (
  <section id="features" className="mx-auto max-w-5xl scroll-mt-20 px-6 py-16">
    <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
      Four captures, one popup
    </h2>
    <p className="text-base-content/70 mt-2 max-w-2xl">
      Everything lives in the toolbar popup — no toolbar clutter, no page
      scripts running unless you ask for a capture.
    </p>
    <div className="mt-8 grid gap-4 sm:grid-cols-2">
      {FEATURES.map(({ icon: Icon, title, body }) => (
        <article
          key={title}
          className="card border-base-300 bg-base-100 border"
        >
          <div className="card-body gap-2">
            <div className="bg-primary/10 text-primary rounded-box flex size-10 items-center justify-center">
              <Icon className="size-5" aria-hidden />
            </div>
            <h3 className="card-title text-base">{title}</h3>
            <p className="text-base-content/70 text-sm">{body}</p>
          </div>
        </article>
      ))}
    </div>
  </section>
);

const STEPS: { title: string; body: ReactNode }[] = [
  {
    title: "Build the extension",
    body: (
      <>
        Clone the repo and run <code>pnpm build</code> — the loadable bundle
        lands in <code>packages/extensions/browsers/dist/open-snap</code>.
      </>
    ),
  },
  {
    title: "Load it unpacked",
    body: (
      <>
        Open <code>chrome://extensions</code>, enable developer mode and choose{" "}
        <em>Load unpacked</em>.
      </>
    ),
  },
  {
    title: "Click the icon",
    body: (
      <>
        Pick a picture or a video, visible part or entire page — the file
        downloads straight to your disk.
      </>
    ),
  },
];

export const HowItWorks: FC = () => (
  <section id="how" className="bg-base-200 scroll-mt-20 py-16">
    <div className="mx-auto max-w-5xl px-6">
      <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Up and running in a minute
      </h2>
      <ol className="mt-8 grid gap-6 sm:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex flex-col gap-2">
            <span className="bg-primary text-primary-content flex size-8 items-center justify-center rounded-full text-sm font-bold">
              {i + 1}
            </span>
            <h3 className="font-semibold">{step.title}</h3>
            <p className="text-base-content/70 text-sm">{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  </section>
);

export const PrivacyNote: FC = () => (
  <section className="mx-auto max-w-5xl px-6 py-16">
    <div className="border-base-300 bg-base-100 flex flex-col gap-4 rounded-box border p-6 sm:flex-row sm:items-center">
      <div className="bg-secondary/10 text-secondary flex size-11 shrink-0 items-center justify-center rounded-box">
        <PiShieldCheck className="size-6" aria-hidden />
      </div>
      <div>
        <h2 className="font-semibold">Private by design</h2>
        <p className="text-base-content/70 mt-1 text-sm">
          Runtime code is dependency-free JavaScript — no remote code, no
          analytics, no telemetry. The only permission that touches page content
          is <code>activeTab</code>, granted per click, and the extension works
          fully offline.
        </p>
      </div>
    </div>
    <div className="mt-10 flex flex-wrap items-center gap-4">
      <Link href="/downloads" className="btn btn-primary">
        Get Open Snap
      </Link>
      <a
        href={`${GITHUB}/releases`}
        target="_blank"
        rel="noreferrer"
        className="btn btn-outline gap-1.5"
      >
        <PiStack aria-hidden />
        Source & releases
        <PiArrowSquareOut className="size-3.5" aria-hidden />
      </a>
    </div>
  </section>
);

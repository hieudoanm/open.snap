import type { Metadata } from "next";
import Link from "next/link";
import type { FC } from "react";
import {
  PiBrowser,
  PiDownloadSimple,
  PiFileZip,
  PiGithubLogo,
} from "react-icons/pi";
import { SiteFooter, SiteHeader } from "@/components/marketing";

export const metadata: Metadata = {
  title: "Downloads",
  description:
    "Install Open Snap — build the extension from source and load it unpacked in Chromium, or grab the packaged zip.",
  alternates: { canonical: "/downloads" },
};

const GITHUB = "https://github.com/hieudoanm/open.snap";

const DownloadsPage: FC = () => (
  <div className="bg-base-200 text-base-content flex min-h-dvh flex-col">
    <SiteHeader />
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Downloads</h1>
      <p className="text-base-content/70 mt-3">
        Open Snap is not on the Chrome Web Store yet — install it straight from
        source in about a minute.
      </p>

      <section className="mt-8 space-y-4">
        <article className="card border-base-300 bg-base-100 border">
          <div className="card-body gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary rounded-box flex size-10 items-center justify-center">
                <PiGithubLogo className="size-5" aria-hidden />
              </div>
              <h2 className="card-title text-base">From source</h2>
            </div>
            <ol className="text-base-content/70 list-decimal space-y-1 pl-5 text-sm">
              <li>
                Clone <code>github.com/hieudoanm/open.snap</code> and run{" "}
                <code>pnpm install && pnpm build</code> at the repo root.
              </li>
              <li>
                Open <code>chrome://extensions</code>, enable{" "}
                <em>Developer mode</em>, click <em>Load unpacked</em> and pick{" "}
                <code>packages/extensions/browsers/dist/open-snap</code>.
              </li>
              <li>Pin Open Snap to the toolbar and click it on any page.</li>
            </ol>
          </div>
        </article>

        <article className="card border-base-300 bg-base-100 border">
          <div className="card-body gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-secondary/10 text-secondary rounded-box flex size-10 items-center justify-center">
                <PiFileZip className="size-5" aria-hidden />
              </div>
              <h2 className="card-title text-base">Packaged zip</h2>
            </div>
            <p className="text-base-content/70 text-sm">
              <code>pnpm build</code> also produces a zip in{" "}
              <code>packages/extensions/browsers/download/</code> — unzip it and
              load the folder as an unpacked extension the same way.
            </p>
          </div>
        </article>

        <article className="card border-base-300 bg-base-100 border">
          <div className="card-body gap-3">
            <div className="flex items-center gap-3">
              <div className="bg-accent/10 text-accent rounded-box flex size-10 items-center justify-center">
                <PiBrowser className="size-5" aria-hidden />
              </div>
              <h2 className="card-title text-base">Requirements</h2>
            </div>
            <ul className="text-base-content/70 list-disc space-y-1 pl-5 text-sm">
              <li>Chromium 116 or newer (Chrome, Edge, Brave, Arc…)</li>
              <li>Node.js 20+ and pnpm to build from source</li>
            </ul>
          </div>
        </article>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <a
          href={GITHUB}
          target="_blank"
          rel="noreferrer"
          className="btn btn-primary gap-1.5"
        >
          <PiDownloadSimple aria-hidden />
          Open the repository
        </a>
        <Link href="/" className="btn btn-ghost">
          Back to overview
        </Link>
      </div>
    </main>
    <SiteFooter />
  </div>
);

export default DownloadsPage;

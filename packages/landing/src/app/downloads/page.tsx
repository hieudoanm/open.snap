import type { Metadata } from 'next';
import type { FC } from 'react';
import {
  PiBrowser,
  PiGoogleChromeLogo,
  PiTerminal,
  PiUploadSimple,
} from 'react-icons/pi';

import DownloadsTemplate from '@/components/templates/DownloadsTemplate';
import type { DownloadCell } from '@/components/templates/DownloadsTemplate';

export const metadata: Metadata = {
  title: 'Downloads',
  description:
    'Download Open Snap — the free, open-source Chromium extension for visible and full-page screenshots plus tab video capture.',
  alternates: { canonical: '/downloads/' },
};

const REPO = 'https://github.com/hieudoanm/open.snap';
const RELEASES = `${REPO}/releases/latest/download`;
const RELEASE_PAGE = `${REPO}/releases/latest`;

const EXTENSIONS: DownloadCell[] = [
  {
    name: 'Chromium',
    icon: PiGoogleChromeLogo,
    desc: 'Chrome, Edge, Brave, Arc — Manifest V3, Chromium 116+.',
    assets: [{ label: '.zip', href: `${RELEASES}/open-snap-chromium.zip` }],
  },
];

const LOAD_UNPACKED = `# 1. Unzip the release asset
unzip open-snap-chromium.zip -d open-snap

# 2. Open chrome://extensions in your browser
# 3. Enable "Developer mode" (top right)
# 4. Click "Load unpacked" and select the open-snap/ folder
# 5. Pin Open Snap to the toolbar and click it on any page`;

const BUILD_FROM_SOURCE = `git clone https://github.com/hieudoanm/open.snap.git
cd open.snap
pnpm install && pnpm build

# Load unpacked from:
#   packages/extensions/browsers/typescript/dist/v3`;

const Downloads: FC = () => (
  <DownloadsTemplate
    title="Download Open Snap"
    tagline="A free, open-source Chromium extension for visible and full-page screenshots, plus visible-tab and full-page scan videos."
    releaseUrl={RELEASE_PAGE}
    sections={[
      {
        icon: PiBrowser,
        title: 'Browser Extension',
        cells: EXTENSIONS,
        cols: 'sm:grid-cols-2',
      },
    ]}
    panels={[
      {
        icon: PiUploadSimple,
        title: 'Load it unpacked',
        body: 'Open Snap is not on the Chrome Web Store — installing the zip takes about a minute:',
        command: LOAD_UNPACKED,
      },
      {
        icon: PiTerminal,
        title: 'Or build from source',
        body: 'Requires Node.js 20+ and pnpm:',
        command: BUILD_FROM_SOURCE,
      },
    ]}
  />
);

export default Downloads;

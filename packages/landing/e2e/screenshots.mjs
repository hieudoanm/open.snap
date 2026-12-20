// e2e/screenshots.mjs — capture the static export with Playwright/Chromium.
//
// Usage:
//   pnpm build                                   # refresh packages/landing/out
//   python3 -m http.server 3600 -d out &          # any static server
//   pnpm e2e:screenshots                          # BASE_URL to override
//
// Output: screenshots/<page>/<NN>-<device>.png
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.BASE_URL ?? 'http://localhost:3600/';
const outDir = 'screenshots';

const pages = [
  { folder: 'home', path: '/' },
  { folder: 'downloads', path: '/downloads/' },
];

const devices = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true },
];

const browser = await chromium.launch();
for (const pageSpec of pages) {
  for (const [index, device] of devices.entries()) {
    const name = `${String(index + 1).padStart(2, '0')}-${device.name}`;
    const dir = join(outDir, pageSpec.folder);
    mkdirSync(dir, { recursive: true });

    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: device.deviceScaleFactor,
      isMobile: device.isMobile ?? false,
    });
    const page = await context.newPage();
    await page.goto(`${base.replace(/\/$/, '')}${pageSpec.path}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(dir, `${name}.png`) });
    await context.close();
    console.log(`ok ${join(dir, `${name}.png`)}`);
  }
}
await browser.close();

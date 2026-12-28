import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Downloads, { metadata } from '../page';

const html = renderToStaticMarkup(<Downloads />);
const RELEASES =
  'https://github.com/hieudoanm/open.snap/releases/latest/download';

describe('downloads page', () => {
  it('exports downloads metadata', () => {
    expect(metadata.title).toBe('Downloads');
    expect(metadata.description).toBeTruthy();
  });

  it('renders the intro with a link to the latest release', () => {
    expect(html).toContain(
      'https://github.com/hieudoanm/open.snap/releases/latest'
    );
    expect(html).toContain('latest release');
  });

  it('renders the browser extension section', () => {
    expect(html).toContain('Browser Extension</h2>');
    expect(html).toContain('Chromium');
  });

  it('links the release asset', () => {
    expect(html).toContain(`${RELEASES}/open-snap-chromium.zip`);
  });

  it('renders install panels', () => {
    expect(html).toContain('Load it unpacked');
    expect(html).toContain('Or build from source');
    expect(html).toContain('chrome://extensions');
    expect(html).toContain('packages/extensions/browsers/typescript/dist/v3');
  });
});

import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DownloadsPage, { metadata as downloadsMetadata } from '../downloads/page';
import ErrorPage from '../error';
import NotFoundPage from '../not-found';
import HomePage, { metadata } from '../page';
import sitemap from '../sitemap';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter-test' }),
}));

import RootLayout, { metadata as rootMetadata } from '../layout';

describe('app routes and metadata', () => {
  it('renders the marketing home page', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain('Snap any page');
    expect(html).toContain('Full-page screenshot');
    expect(html).toContain('Private by design');
    expect(metadata.description).toContain('Chromium extension');
    expect(metadata.alternates?.canonical).toBe('/');
  });

  it('renders the downloads page', () => {
    const html = renderToStaticMarkup(<DownloadsPage />);
    expect(html).toContain('Load unpacked');
    expect(html).toContain('dist/open-snap');
    expect(html).toContain('Chromium 116');
    expect(downloadsMetadata.alternates?.canonical).toBe('/downloads');
  });

  it('renders the root layout with theme initialization and JSON-LD', () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main>route child</main>
      </RootLayout>
    );
    expect(html).toContain('<html');
    expect(html).toContain('inter-test');
    expect(html).toContain('open-snap-theme');
    expect(html).toContain('application/ld+json');
    expect(rootMetadata.metadataBase?.toString()).toBe(
      'https://hieudoanm.github.io/open.snap/'
    );
    expect(JSON.stringify(rootMetadata.icons)).toContain('favicon.svg');
  });

  it('renders not-found and error states', () => {
    const notFound = renderToStaticMarkup(<NotFoundPage />);
    expect(notFound).toContain('404');
    expect(notFound).toContain('Page not found');

    const error = renderToStaticMarkup(
      <ErrorPage error={new Error('render failed')} reset={vi.fn()} />
    );
    expect(error).toContain('Something went wrong');
    expect(error).toContain('Try again');
  });

  it('exposes sitemap entries for home and downloads', () => {
    const entries = sitemap();
    expect(entries).toHaveLength(2);
    expect(entries[0].url).toBe('https://hieudoanm.github.io/open.snap/');
    expect(entries[1].url).toBe(
      'https://hieudoanm.github.io/open.snap/downloads'
    );
  });
});

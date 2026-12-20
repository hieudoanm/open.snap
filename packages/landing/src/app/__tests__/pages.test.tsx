import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import DownloadsPage, {
  metadata as downloadsMetadata,
} from '../downloads/page';
import ErrorPage from '../error';
import GlobalErrorPage from '../global-error';
import LoadingPage from '../loading';
import NotFoundPage from '../not-found';
import HomePage, { metadata } from '../page';
import sitemap from '../sitemap';

vi.mock('next/font/google', () => ({
  Inter: () => ({ className: 'inter-test' }),
}));

import RootLayout, { metadata as rootMetadata } from '../layout';

describe('app routes and metadata', () => {
  it('renders the home page', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain('Snap any page. Record any tab.');
    expect(html).toContain('Full-page screenshots');
    expect(html).toContain('Private by design');
    expect(html).toContain('How it works');
    expect(html).toContain('--repo');
    expect(html).toContain('open-snap-chromium.zip');
    expect(html).toContain('Ready to snap?');
    expect(metadata.alternates?.canonical).toBe('/');
  });

  it('renders the downloads page', () => {
    const html = renderToStaticMarkup(<DownloadsPage />);
    expect(html).toContain('Download Open Snap');
    expect(html).toContain('open-snap-chromium.zip');
    expect(html).toContain('Load unpacked');
    expect(downloadsMetadata.title).toBe('Downloads');
    expect(downloadsMetadata.alternates?.canonical).toBe('/downloads/');
  });

  it('renders the root layout with navbar, footer, theme init and JSON-LD', () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main>route child</main>
      </RootLayout>
    );
    expect(html).toContain('<html');
    expect(html).toContain('inter-test');
    expect(html).toContain('open-snap-theme');
    expect(html).toContain('application/ld+json');
    expect(html).toContain('Open Snap');
    expect(html).toContain('https://github.com/hieudoanm/open.snap');
    expect(html).toContain('route child');
    expect(rootMetadata.metadataBase?.toString()).toBe(
      'https://hieudoanm.github.io/open.snap/'
    );
    expect(JSON.stringify(rootMetadata.icons)).toContain('favicon.svg');
  });

  it('renders not-found, error, global-error and loading states', () => {
    const notFound = renderToStaticMarkup(<NotFoundPage />);
    expect(notFound).toContain('404');
    expect(notFound).toContain('Back home');

    const error = renderToStaticMarkup(
      <ErrorPage error={new Error('render failed')} reset={vi.fn()} />
    );
    expect(error).toContain('Something went wrong');
    expect(error).toContain('render failed');
    expect(error).toContain('Try again');

    const globalError = renderToStaticMarkup(
      <GlobalErrorPage error={new Error('boom')} reset={vi.fn()} />
    );
    expect(globalError).toContain('Something went wrong');

    const loading = renderToStaticMarkup(<LoadingPage />);
    expect(loading).toContain('loading-spinner');
  });

  it('builds a sitemap with home and downloads', () => {
    const entries = sitemap();
    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain('https://hieudoanm.github.io/open.snap/');
    expect(urls).toContain('https://hieudoanm.github.io/open.snap/downloads/');
  });
});

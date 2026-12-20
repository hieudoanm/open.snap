import type { MetadataRoute } from 'next';

export const dynamic = 'force-static';

const SITE_URL = 'https://hieudoanm.github.io/open.snap/';

const sitemap = (): MetadataRoute.Sitemap => [
  { url: `${SITE_URL}`, changeFrequency: 'weekly', priority: 1 },
  { url: `${SITE_URL}downloads/`, changeFrequency: 'weekly', priority: 0.9 },
];

export default sitemap;

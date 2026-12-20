import { afterEach, describe, expect, it, vi } from 'vitest';

async function importBase(nodeEnv: string): Promise<string> {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', nodeEnv);
  const mod = await import('./paths');
  return mod.BASE;
}

describe('BASE path helper', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('uses the production base path', async () => {
    expect(await importBase('production')).toBe('/open.snap');
  });

  it('uses an empty base path outside production', async () => {
    expect(await importBase('development')).toBe('');
  });
});

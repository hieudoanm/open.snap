import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const readPackageFile = (path: string): string =>
  readFileSync(resolve(process.cwd(), path), 'utf8');

const readManifest = () =>
  JSON.parse(readPackageFile('public/manifest/v3/manifest.json')) as {
    name?: string;
    version?: string;
    manifest_version?: number;
    action?: { default_popup?: unknown };
    background?: { service_worker?: string };
    permissions?: string[];
    host_permissions?: string[];
  };

describe('build packaging configuration', () => {
  it('uses the Open Snap product and artifact names', () => {
    const packageJson = JSON.parse(readPackageFile('package.json')) as {
      name?: string;
    };
    const makefile = readPackageFile('Makefile');

    expect(packageJson.name).toBe('@open.snap/browser');
    expect(makefile).toContain('NAME = open-snap');
    expect(makefile).toContain('$(NAME)-chromium.zip');
    expect(readManifest().name).toBe('Open Snap');
  });

  it('packages a Chromium MV3 service-worker build', () => {
    const manifest = readManifest();

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.background?.service_worker).toBe('background.js');
    expect(manifest.permissions).toEqual(
      expect.arrayContaining([
        'activeTab',
        'scripting',
        'tabCapture',
        'offscreen',
        'downloads',
        'storage',
      ])
    );
    expect(manifest.host_permissions).toBeUndefined();
  });

  it('does not package a toolbar popup', () => {
    const makefile = readPackageFile('Makefile');
    const viteConfig = readPackageFile('vite.config.mts');

    expect(readManifest().action?.default_popup).toBeUndefined();
    expect(makefile).not.toContain('popup.html');
    expect(viteConfig).not.toContain('popup.html');
  });
});

import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const ENTRY = process.env.ENTRY ?? '';
const ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUT = resolve(ROOT, '.build');

const lib = (entry: string, name: string) => ({
  build: {
    outDir: resolve(OUT, ENTRY),
    emptyOutDir: true,
    publicDir: false,
    target: 'es2022',
    lib: { entry: resolve(ROOT, entry), formats: ['iife' as const], name },
    rollupOptions: { output: { entryFileNames: 'index.js' } },
  },
});

export default defineConfig(() => {
  if (ENTRY === 'content')
    return lib('src/content/index.ts', 'OpenSnapContent');
  if (ENTRY === 'background')
    return lib('src/background/index.ts', 'OpenSnapBackground');
  if (ENTRY === 'offscreen')
    return lib('src/offscreen/index.ts', 'OpenSnapOffscreen');
  throw new Error('Set ENTRY=content, ENTRY=background, or ENTRY=offscreen.');
});

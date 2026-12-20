import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const staging = path.join(root, 'dist', 'open-snap');
const artifact = path.join(root, 'download', 'open-snap-chromium.zip');
const requiredFiles = [
  'manifest.json',
  'background.js',
  'content.js',
  'offscreen.html',
  'offscreen.js',
  'popup.html',
  'popup.css',
  'popup.js'
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(staging, file))) throw new Error(`Missing build output: ${file}`);
}
const manifest = JSON.parse(fs.readFileSync(path.join(staging, 'manifest.json'), 'utf8'));
for (const icon of Object.values(manifest.icons || {})) {
  if (!fs.existsSync(path.join(staging, icon))) throw new Error(`Missing icon: ${icon}`);
}

fs.mkdirSync(path.dirname(artifact), { recursive: true });
fs.rmSync(artifact, { force: true });
execFileSync('zip', ['-qr', artifact, '.'], { cwd: staging, stdio: 'inherit' });
console.log(`Built ${path.relative(root, artifact)}`);

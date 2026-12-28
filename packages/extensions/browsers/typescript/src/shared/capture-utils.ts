import type { BrowserTabLike } from './types';

export function sanitizeFilenamePart(value: unknown): string {
  return (
    String(value || 'page')
      // eslint-disable-next-line no-control-regex
      .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '')
      .slice(0, 70) || 'page'
  );
}

export function timestamp(date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return (
    [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join(
      '-'
    ) +
    `-${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`
  );
}

export function buildFilename(
  tab: Pick<BrowserTabLike, 'title'>,
  kind: string,
  extension: string,
  date = new Date()
): string {
  return `open-snap/${kind}-${sanitizeFilenamePart(tab.title)}-${timestamp(date)}.${extension}`;
}

export function approximateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Math.floor((base64.length * 3) / 4);
}

export function axisPositions(maximum: number, viewportSize: number): number[] {
  if (maximum <= 0) return [0];
  const positions: number[] = [];
  for (let position = 0; position < maximum; position += viewportSize) {
    positions.push(Math.min(position, maximum));
  }
  if (positions[positions.length - 1] !== maximum) positions.push(maximum);
  return positions;
}

export function clampQuality(value: unknown): number {
  const quality = Number(value) || 0.92;
  return Math.min(1, Math.max(0.5, quality));
}

export function clampScanSpeed(value: unknown): number {
  return Math.min(1600, Math.max(200, Number(value) || 650));
}

export function formatBytes(bytes: number | undefined): string {
  if (!Number.isFinite(bytes)) return '';
  const size = Number(bytes);
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatElapsed(
  startedAt: number | undefined,
  now = Date.now()
): string {
  if (!startedAt) return '';
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

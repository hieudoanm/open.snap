import { describe, expect, it } from 'vitest';
import {
  approximateDataUrlBytes,
  axisPositions,
  buildFilename,
  clampQuality,
  clampScanSpeed,
  formatBytes,
  formatElapsed,
  sanitizeFilenamePart,
  timestamp,
} from '../capture-utils';

describe('sanitizeFilenamePart', () => {
  it('strips illegal characters and collapses whitespace', () => {
    expect(sanitizeFilenamePart('my <page>: "test"/\\|?*')).toBe(
      'my-page-test'
    );
    expect(sanitizeFilenamePart('a   b\tc')).toBe('a-bc'); // tab is a control char, stripped first
  });

  it('trims leading/trailing dashes and dots and caps length', () => {
    expect(sanitizeFilenamePart('---name...')).toBe('name');
    expect(sanitizeFilenamePart('x'.repeat(100))).toHaveLength(70);
  });

  it('falls back to page for empty input', () => {
    expect(sanitizeFilenamePart('')).toBe('page');
    expect(sanitizeFilenamePart(null)).toBe('page');
    expect(sanitizeFilenamePart('...')).toBe('page');
  });
});

describe('timestamp', () => {
  it('formats a zero-padded timestamp', () => {
    const date = new Date(2026, 0, 5, 9, 7, 3);
    expect(timestamp(date)).toBe('2026-01-05-09-07-03');
  });
});

describe('buildFilename', () => {
  it('builds an open-snap path with sanitized title', () => {
    const name = buildFilename(
      { title: 'Hello World' },
      'visible-photo',
      'png',
      new Date(2026, 0, 5)
    );
    expect(name).toMatch(
      /^open-snap\/visible-photo-Hello-World-\d{4}-\d{2}-\d{2}-.*\.png$/
    );
  });

  it('falls back to page when title is missing', () => {
    expect(buildFilename({}, 'kind', 'jpg')).toContain('kind-page-');
  });
});

describe('approximateDataUrlBytes', () => {
  it('estimates decoded size from base64 length', () => {
    expect(approximateDataUrlBytes('data:image/png;base64,AAAA')).toBe(3);
    expect(approximateDataUrlBytes('data:,')).toBe(0);
  });
});

describe('axisPositions', () => {
  it('returns [0] when maximum is not positive', () => {
    expect(axisPositions(0, 100)).toEqual([0]);
    expect(axisPositions(-5, 100)).toEqual([0]);
  });

  it('steps by viewport size and includes the maximum', () => {
    expect(axisPositions(250, 100)).toEqual([0, 100, 200, 250]);
    expect(axisPositions(200, 100)).toEqual([0, 100, 200]);
  });

  it('handles viewport larger than maximum', () => {
    expect(axisPositions(50, 100)).toEqual([0, 50]);
  });
});

describe('clampQuality', () => {
  it('defaults to 0.92 and clamps to [0.5, 1]', () => {
    expect(clampQuality(undefined)).toBe(0.92);
    expect(clampQuality('bad')).toBe(0.92);
    expect(clampQuality(0.1)).toBe(0.5);
    expect(clampQuality(2)).toBe(1);
    expect(clampQuality(0.8)).toBe(0.8);
  });
});

describe('clampScanSpeed', () => {
  it('defaults to 650 and clamps to [200, 1600]', () => {
    expect(clampScanSpeed(undefined)).toBe(650);
    expect(clampScanSpeed(0)).toBe(650);
    expect(clampScanSpeed(100)).toBe(200);
    expect(clampScanSpeed(9999)).toBe(1600);
    expect(clampScanSpeed(900)).toBe(900);
  });
});

describe('formatBytes', () => {
  it('returns empty for non-finite input', () => {
    expect(formatBytes(undefined)).toBe('');
    expect(formatBytes(Number.NaN)).toBe('');
  });

  it('formats KB and MB', () => {
    expect(formatBytes(512)).toBe('1 KB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB');
    expect(formatBytes(1536 * 1024)).toBe('1.5 MB');
  });
});

describe('formatElapsed', () => {
  it('returns empty without a start time', () => {
    expect(formatElapsed(undefined)).toBe('');
    expect(formatElapsed(0)).toBe('');
  });

  it('formats m:ss and clamps negative durations', () => {
    const now = 1_000_000;
    expect(formatElapsed(now - 65_000, now)).toBe('1:05');
    expect(formatElapsed(now + 5000, now)).toBe('0:00');
    expect(formatElapsed(now - 3_700_000, now)).toBe('61:40');
  });
});

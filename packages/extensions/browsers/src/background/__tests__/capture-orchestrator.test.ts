import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CaptureOrchestrator,
  MAX_FULL_PAGE_TILES,
  type CaptureDependencies,
} from '../capture-orchestrator';
import { JobTracker } from '../jobs';
import { CaptureRateLimiter } from '../rate-limiter';
import type { PageMetrics } from '../../shared/types';

const TAB = { id: 3, windowId: 9, title: 'Example Page' };

function metrics(overrides: Partial<PageMetrics> = {}): PageMetrics {
  return {
    x: 0,
    y: 0,
    width: 1280,
    height: 800,
    viewportWidth: 1280,
    viewportHeight: 800,
    maxX: 0,
    maxY: 0,
    devicePixelRatio: 1,
    ...overrides,
  };
}

interface MockDeps extends CaptureDependencies {}

function makeDeps(overrides: Partial<CaptureDependencies> = {}): MockDeps {
  return {
    getActiveTab: vi.fn(async () => TAB) as never,
    assertTabStillActive: vi.fn(async () => TAB) as never,
    captureVisibleTab: vi.fn(async () => 'data:image/png;base64,AAAA') as never,
    downloadObjectUrl: vi.fn(async () => 42) as never,
    ensureOffscreen: vi.fn(async () => undefined) as never,
    sendOffscreen: vi.fn(async () => ({
      objectUrl: 'blob:x',
      bytes: 10,
    })) as never,
    injectContent: vi.fn(async () => undefined) as never,
    sendContent: vi.fn(async () => ({ metrics: metrics() })) as never,
    ...overrides,
  };
}

function makeOrchestrator(deps: CaptureDependencies) {
  const jobs = new JobTracker();
  const limiter = new CaptureRateLimiter(
    0,
    () => 0,
    async () => undefined
  );
  return { orchestrator: new CaptureOrchestrator(deps, jobs, limiter), jobs };
}

describe('CaptureOrchestrator.captureVisiblePhoto', () => {
  beforeEach(() => vi.clearAllMocks());

  it('captures, converts to blob url and downloads', async () => {
    const deps = makeDeps();
    const { orchestrator, jobs } = makeOrchestrator(deps);
    const result = await orchestrator.captureVisiblePhoto({});

    expect(result.downloadId).toBe(42);
    expect(result.message).toContain('Visible screenshot');
    expect(deps.sendOffscreen).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'blob-url-from-data-url' })
    );
    expect(deps.downloadObjectUrl).toHaveBeenCalledWith(
      'blob:x',
      expect.stringContaining('visible-photo')
    );
    expect(jobs.capture).toBeNull();
  });

  it('uses jpeg format with quality', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    await orchestrator.captureVisiblePhoto({ format: 'jpeg', quality: 0.5 });

    expect(deps.captureVisibleTab).toHaveBeenCalledWith(9, {
      format: 'jpeg',
      quality: 50,
    });
    expect(deps.downloadObjectUrl).toHaveBeenCalledWith(
      'blob:x',
      expect.stringContaining('.jpg')
    );
  });

  it('falls back to data-url size when blob bytes are missing', async () => {
    const deps = makeDeps({
      sendOffscreen: vi.fn(async () => ({})) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    const result = await orchestrator.captureVisiblePhoto({});
    expect(result.bytes).toBeGreaterThan(0);
  });

  it('wraps captureVisibleTab errors', async () => {
    const deps = makeDeps({
      captureVisibleTab: vi.fn(async () => {
        throw new Error('denied');
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.captureVisiblePhoto({})).rejects.toThrow(
      'The browser refused to capture this tab: denied'
    );
  });

  it('rejects non-Error capture failures with String()', async () => {
    const deps = makeDeps({
      captureVisibleTab: vi.fn(async () => {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw 'nope';
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.captureVisiblePhoto({})).rejects.toThrow('nope');
  });

  it('fails when a capture is already running', async () => {
    const deps = makeDeps();
    const { orchestrator, jobs } = makeOrchestrator(deps);
    jobs.beginRecording({
      id: 'r',
      mode: 'visible',
      tabId: 1,
      title: 't',
      startedAt: 1,
      scanSpeed: 1,
      filename: 'f',
    });
    await expect(orchestrator.captureVisiblePhoto({})).rejects.toThrow(
      'Stop the active recording'
    );
  });
});

describe('CaptureOrchestrator.captureFullPhoto', () => {
  function fullPageDeps(
    sendContentImpl?: CaptureDependencies['sendContent']
  ): MockDeps {
    return makeDeps({
      sendContent:
        sendContentImpl ??
        (vi.fn(async (_tabId: number, message: Record<string, unknown>) => {
          if (
            message.type === 'capture-prepare' ||
            message.type === 'capture-warm'
          ) {
            return { metrics: metrics({ maxY: 800, maxX: 0 }) };
          }
          return { metrics: metrics({ maxY: 800 }) };
        }) as never),
    });
  }

  it('stitches a single-tile page', async () => {
    const deps = fullPageDeps();
    const { orchestrator } = makeOrchestrator(deps);
    const result = await orchestrator.captureFullPhoto({});

    expect(result.message).toContain('Full-page screenshot saved');
    expect(result.downloadId).toBe(42);
    expect(deps.sendOffscreen).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'prepare-stitch' })
    );
    expect(deps.sendOffscreen).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'finish-stitch' })
    );
    expect(deps.sendContent).toHaveBeenCalledWith(3, {
      type: 'capture-restore',
    });
  });

  it('warms the page when requested and iterates multiple tiles', async () => {
    const deps = fullPageDeps(
      vi.fn(async (_tabId: number, message: Record<string, unknown>) => {
        if (
          message.type === 'capture-prepare' ||
          message.type === 'capture-warm'
        ) {
          return { metrics: metrics({ maxY: 1600, viewportHeight: 800 }) };
        }
        return { metrics: metrics({ maxY: 1600 }) };
      }) as never
    );
    const { orchestrator } = makeOrchestrator(deps);
    const result = await orchestrator.captureFullPhoto({ warm: true });

    expect(deps.sendContent).toHaveBeenCalledWith(3, { type: 'capture-warm' });
    expect(result.frames).toBeUndefined(); // stitch result comes from offscreen mock
    const scrollCalls = (
      deps.sendContent as ReturnType<typeof vi.fn>
    ).mock.calls.filter(
      ([, m]) => (m as { type: string }).type === 'capture-scroll'
    );
    expect(scrollCalls.length).toBe(3); // y positions 0, 800, 1600
    expect(scrollCalls[1][1]).toMatchObject({ hideFixed: true });
  });

  it('restores and throws when the page exceeds the tile cap', async () => {
    const huge = metrics({
      maxY: 800 * (MAX_FULL_PAGE_TILES + 1),
      viewportHeight: 800,
    });
    const deps = makeDeps({
      sendContent: vi.fn(async (_t: number, m: Record<string, unknown>) => ({
        metrics: m.type === 'capture-scroll' ? huge : huge,
      })) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.captureFullPhoto({})).rejects.toThrow(
      'too large to capture safely'
    );
    expect(deps.sendContent).toHaveBeenCalledWith(3, {
      type: 'capture-restore',
    });
  });

  it('cancels the stitch and rethrows on mid-capture failure', async () => {
    let scrollCount = 0;
    const deps = makeDeps({
      sendContent: vi.fn(async (_t: number, m: Record<string, unknown>) => {
        if (m.type === 'capture-scroll' && ++scrollCount > 1)
          throw new Error('scroll died');
        return { metrics: metrics({ maxY: 2400, viewportHeight: 800 }) };
      }) as never,
    });
    const { orchestrator, jobs } = makeOrchestrator(deps);
    await expect(orchestrator.captureFullPhoto({})).rejects.toThrow(
      'scroll died'
    );
    expect(deps.sendOffscreen).toHaveBeenCalledWith({ type: 'cancel-stitch' });
    expect(jobs.capture).toBeNull();
    expect(deps.sendContent).toHaveBeenCalledWith(3, {
      type: 'capture-restore',
    });
  });

  it('uses jpeg format and clamps quality for stitch', async () => {
    const deps = fullPageDeps();
    const { orchestrator } = makeOrchestrator(deps);
    await orchestrator.captureFullPhoto({ format: 'jpeg', quality: 3 });
    expect(deps.sendOffscreen).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'prepare-stitch',
        format: 'jpeg',
        quality: 1,
      })
    );
  });

  it('swallows restore errors in the finally path', async () => {
    const deps = makeDeps({
      sendContent: vi.fn(async (_t: number, m: Record<string, unknown>) => {
        if (m.type === 'capture-restore') throw new Error('restore failed');
        return { metrics: metrics({ maxY: 800 }) };
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.captureFullPhoto({})).resolves.toBeDefined();
  });

  it('surfaces stitch result fields in the response', async () => {
    const deps = makeDeps({
      sendOffscreen: vi.fn(async (message: Record<string, unknown>) => {
        if (message.type === 'finish-stitch') {
          return {
            objectUrl: 'blob:stitched',
            bytes: 999,
            width: 1280,
            height: 1600,
            frames: 2,
            downscaled: false,
            mimeType: 'image/png',
          };
        }
        return { objectUrl: 'blob:x', bytes: 10 };
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    const result = await orchestrator.captureFullPhoto({});
    expect(result.width).toBe(1280);
    expect(result.height).toBe(1600);
    expect(result.frames).toBe(2);
    expect(result.mimeType).toBe('image/png');
    expect(result.objectUrl).toBeUndefined();
    expect(result.message).toContain('1280×1600');
  });
});

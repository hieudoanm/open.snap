import { describe, expect, it, vi } from 'vitest';
import {
  PageCaptureController,
  type PageControllerHost,
} from '../page-controller';
import type { PageMetrics } from '../../shared/types';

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

function makeHost(current: PageMetrics = metrics()) {
  const host: PageControllerHost = {
    metrics: vi.fn(() => current),
    scrollTo: vi.fn(),
    suppressSmoothScrolling: vi.fn(),
    restoreSmoothScrolling: vi.fn(),
    hideRepeatedFixedElements: vi.fn(() => 2),
    restoreRepeatedFixedElements: vi.fn(),
    hiddenFixedCount: vi.fn(() => 2),
    settleAfterScroll: vi.fn(async () => undefined),
    sleep: vi.fn(async () => undefined),
  };
  return host;
}

describe('PageCaptureController.prepareCapture', () => {
  it('records scroll origin and prepares the page', async () => {
    const host = makeHost(metrics({ x: 10, y: 20 }));
    const controller = new PageCaptureController(host);
    const result = await controller.prepareCapture();

    expect(result.metrics.x).toBe(10);
    expect(host.restoreRepeatedFixedElements).toHaveBeenCalled();
    expect(host.suppressSmoothScrolling).toHaveBeenCalled();
  });
});

describe('PageCaptureController.warmCapture', () => {
  it('scrolls through warm positions and returns to origin', async () => {
    const host = makeHost(metrics({ maxY: 2000, viewportHeight: 800 }));
    const controller = new PageCaptureController(host);
    await controller.prepareCapture();

    const result = await controller.warmCapture();
    expect(result.warmedPositions).toBeGreaterThan(0);
    expect(host.scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(host.settleAfterScroll).toHaveBeenCalledWith(180);
    expect(result.metrics.maxY).toBe(2000);
  });

  it('uses current position when prepareCapture was not called', async () => {
    const host = makeHost(
      metrics({ x: 5, y: 7, maxY: 500, viewportHeight: 800 })
    );
    const controller = new PageCaptureController(host);
    const result = await controller.warmCapture();
    expect(result.warmedPositions).toBe(2); // positions 0 and maxY=500
    expect(host.scrollTo).toHaveBeenCalledWith(5, 7);
  });

  it('caps warm positions at 120', async () => {
    const host = makeHost(metrics({ maxY: 800 * 200, viewportHeight: 800 }));
    const controller = new PageCaptureController(host);
    const result = await controller.warmCapture();
    expect(result.warmedPositions).toBe(120);
  });
});

describe('PageCaptureController.scrollForCapture', () => {
  it('scrolls to the requested position and hides fixed elements', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    const result = await controller.scrollForCapture({
      x: 100,
      y: 200,
      hideFixed: true,
    });

    expect(host.scrollTo).toHaveBeenCalledWith(100, 200);
    expect(host.hideRepeatedFixedElements).toHaveBeenCalled();
    expect(host.settleAfterScroll).toHaveBeenCalledWith();
    expect(result.hiddenFixedElements).toBe(2);
  });

  it('defaults coordinates to 0 and skips hiding', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    const result = await controller.scrollForCapture({});
    expect(host.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(host.hideRepeatedFixedElements).not.toHaveBeenCalled();
    expect(result.hiddenFixedElements).toBe(2);
  });
});

describe('PageCaptureController.restoreCapture', () => {
  it('restores fixed elements, scroll and smooth scrolling', async () => {
    const host = makeHost(metrics({ x: 3, y: 4 }));
    const controller = new PageCaptureController(host);
    await controller.prepareCapture();
    await controller.restoreCapture();

    expect(host.restoreRepeatedFixedElements).toHaveBeenCalled();
    expect(host.scrollTo).toHaveBeenCalledWith(3, 4);
    expect(host.restoreSmoothScrolling).toHaveBeenCalled();
    expect(host.settleAfterScroll).toHaveBeenCalledWith(20);
  });

  it('works without a prior prepareCapture', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    await controller.restoreCapture();
    expect(host.restoreSmoothScrolling).toHaveBeenCalled();
  });
});

describe('PageCaptureController video scan', () => {
  it('prepareVideoScan scrolls to top and settles', async () => {
    const host = makeHost(metrics({ x: 8, y: 9 }));
    const controller = new PageCaptureController(host);
    await controller.prepareVideoScan();

    expect(host.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(host.suppressSmoothScrolling).toHaveBeenCalled();
    expect(host.settleAfterScroll).toHaveBeenCalledWith(350);
  });

  it('scrollVideoScan scrolls, sleeps and returns metrics', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    const result = await controller.scrollVideoScan({ x: 1, y: 2 });
    expect(host.scrollTo).toHaveBeenCalledWith(1, 2);
    expect(host.sleep).toHaveBeenCalledWith(20);
    expect(result.metrics).toBeDefined();
  });

  it('scrollVideoScan defaults coordinates', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    await controller.scrollVideoScan({});
    expect(host.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('restoreVideoScan restores origin and smooth scrolling', async () => {
    const host = makeHost(metrics({ x: 6, y: 7 }));
    const controller = new PageCaptureController(host);
    await controller.prepareVideoScan();
    await controller.restoreVideoScan();

    expect(host.scrollTo).toHaveBeenLastCalledWith(6, 7);
    expect(host.restoreSmoothScrolling).toHaveBeenCalled();
    expect(host.settleAfterScroll).toHaveBeenCalledWith(20);
  });

  it('restoreVideoScan works without prepare', async () => {
    const host = makeHost();
    const controller = new PageCaptureController(host);
    await controller.restoreVideoScan();
    expect(host.restoreSmoothScrolling).toHaveBeenCalled();
  });
});

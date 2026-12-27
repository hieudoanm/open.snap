import { FixedElementHider } from '../content/fixed-elements';
import { mountSnapWidget, OPEN_SNAP_WIDGET_ID } from '../content/widget';
import { PageCaptureController } from '../content/page-controller';
import { installRuntimeMessageHandler } from '../shared/messaging';
import type { PageMetrics } from '../shared/types';

declare global {
  interface Window {
    __openSnapContentScript?: boolean;
  }
}

if (!window.__openSnapContentScript) {
  window.__openSnapContentScript = true;

  let originalDocumentScrollBehavior: string | null = null;
  let originalBodyScrollBehavior = '';
  const fixedElementHider = new FixedElementHider();

  const sleep = (milliseconds: number): Promise<void> =>
    new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  function currentMetrics(): PageMetrics {
    const documentElement = document.documentElement;
    const body = document.body;
    const width = Math.max(
      documentElement?.scrollWidth || 0,
      documentElement?.clientWidth || 0,
      body?.scrollWidth || 0,
      body?.clientWidth || 0,
      window.innerWidth || 0
    );
    const height = Math.max(
      documentElement?.scrollHeight || 0,
      documentElement?.clientHeight || 0,
      body?.scrollHeight || 0,
      body?.clientHeight || 0,
      window.innerHeight || 0
    );
    const viewportWidth = Math.max(
      1,
      window.innerWidth || documentElement.clientWidth || 1
    );
    const viewportHeight = Math.max(
      1,
      window.innerHeight || documentElement.clientHeight || 1
    );

    return {
      x: Math.max(0, Math.round(window.scrollX || 0)),
      y: Math.max(0, Math.round(window.scrollY || 0)),
      width,
      height,
      viewportWidth,
      viewportHeight,
      maxX: Math.max(0, width - viewportWidth),
      maxY: Math.max(0, height - viewportHeight),
      devicePixelRatio: window.devicePixelRatio || 1,
    };
  }

  function suppressSmoothScrolling(): void {
    if (originalDocumentScrollBehavior !== null) return;
    originalDocumentScrollBehavior =
      document.documentElement.style.scrollBehavior;
    originalBodyScrollBehavior = document.body?.style.scrollBehavior || '';
    document.documentElement.style.setProperty(
      'scroll-behavior',
      'auto',
      'important'
    );
    if (document.body)
      document.body.style.setProperty('scroll-behavior', 'auto', 'important');
  }

  function restoreSmoothScrolling(): void {
    if (originalDocumentScrollBehavior === null) return;
    document.documentElement.style.scrollBehavior =
      originalDocumentScrollBehavior;
    if (document.body)
      document.body.style.scrollBehavior = originalBodyScrollBehavior;
    originalDocumentScrollBehavior = null;
    originalBodyScrollBehavior = '';
  }

  async function settleAfterScroll(delay = 70): Promise<void> {
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => window.setTimeout(resolve, delay));
      });
    });
  }

  function scrollToPosition(x: number, y: number): void {
    window.scrollTo(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)));
  }

  const controller = new PageCaptureController({
    metrics: currentMetrics,
    scrollTo: scrollToPosition,
    suppressSmoothScrolling,
    restoreSmoothScrolling,
    hideRepeatedFixedElements: () =>
      fixedElementHider.hide(window.innerWidth, window.innerHeight),
    restoreRepeatedFixedElements: () => fixedElementHider.restore(),
    hiddenFixedCount: () => fixedElementHider.hiddenCount,
    settleAfterScroll,
    sleep,
  });

  async function handleContentMessage(
    message: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    switch (message.type) {
      case 'mount-widget': {
        if (document.getElementById(OPEN_SNAP_WIDGET_ID))
          return { mounted: false };
        mountSnapWidget();
        return { mounted: true };
      }
      case 'capture-prepare':
        return controller.prepareCapture();
      case 'capture-warm':
        return controller.warmCapture();
      case 'capture-scroll':
        return controller.scrollForCapture(message);
      case 'capture-restore':
        return controller.restoreCapture();
      case 'video-scan-prepare':
        return controller.prepareVideoScan();
      case 'video-scan-scroll':
        return controller.scrollVideoScan(message);
      case 'video-scan-restore':
        return controller.restoreVideoScan();
      default:
        throw new Error(`Unknown content command: ${String(message.type)}`);
    }
  }

  installRuntimeMessageHandler('content', handleContentMessage);
}

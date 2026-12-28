import {
  axisPositions,
  approximateDataUrlBytes,
  buildFilename,
  clampQuality,
} from '../shared/capture-utils';
import type {
  BrowserTabLike,
  CaptureJob,
  DownloadedFile,
  ImageOptions,
  PageMetrics,
  StitchResult,
} from '../shared/types';
import { CaptureRateLimiter } from './rate-limiter';
import { JobTracker } from './jobs';

export const MAX_FULL_PAGE_TILES = 400;

export interface CaptureDependencies {
  getActiveTab(): Promise<BrowserTabLike>;
  assertTabStillActive(tabId: number): Promise<BrowserTabLike>;
  captureVisibleTab(
    windowId: number,
    imageDetails: { format: 'png' | 'jpeg'; quality?: number }
  ): Promise<string>;
  downloadObjectUrl(objectUrl: string, filename: string): Promise<number>;
  ensureOffscreen(): Promise<void>;
  sendOffscreen(
    message: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
  injectContent(tabId: number): Promise<void>;
  sendContent(
    tabId: number,
    message: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
}

export class CaptureOrchestrator {
  constructor(
    private readonly dependencies: CaptureDependencies,
    private readonly jobs: JobTracker,
    private readonly rateLimiter = new CaptureRateLimiter()
  ) {}

  async captureVisiblePhoto(options: ImageOptions): Promise<DownloadedFile> {
    this.jobs.assertIdleForCapture();
    const tab = await this.dependencies.getActiveTab();
    await this.dependencies.ensureOffscreen();
    const format = options.format === 'jpeg' ? 'jpeg' : 'png';
    const dataUrl = await this.captureVisibleFrame(tab, options);
    const filename = buildFilename(
      tab,
      'visible-photo',
      format === 'jpeg' ? 'jpg' : 'png'
    );
    const blobUrl = await this.dependencies.sendOffscreen({
      type: 'blob-url-from-data-url',
      dataUrl,
    });
    const downloadId = await this.dependencies.downloadObjectUrl(
      String(blobUrl.objectUrl),
      filename
    );

    return {
      downloadId,
      bytes: Number(blobUrl.bytes) || approximateDataUrlBytes(dataUrl),
      message: 'Visible screenshot saved to Downloads',
    };
  }

  async captureFullPhoto(
    options: ImageOptions
  ): Promise<StitchResult & { message: string }> {
    this.jobs.assertIdleForCapture();
    const tab = await this.dependencies.getActiveTab();
    await this.dependencies.ensureOffscreen();
    await this.dependencies.injectContent(tab.id);

    const prepared = await this.dependencies.sendContent(tab.id, {
      type: 'capture-prepare',
    });
    let metrics = prepared.metrics as PageMetrics;
    if (options.warm) {
      const warmed = await this.dependencies.sendContent(tab.id, {
        type: 'capture-warm',
      });
      metrics = warmed.metrics as PageMetrics;
    }

    const horizontalPositions = axisPositions(
      metrics.maxX,
      metrics.viewportWidth
    );
    const verticalPositions = axisPositions(
      metrics.maxY,
      metrics.viewportHeight
    );
    const totalTiles = horizontalPositions.length * verticalPositions.length;
    if (totalTiles > MAX_FULL_PAGE_TILES) {
      await this.dependencies
        .sendContent(tab.id, { type: 'capture-restore' })
        .catch(() => undefined);
      throw new Error('This page is too large to capture safely.');
    }

    const format = options.format === 'jpeg' ? 'jpeg' : 'png';
    const filename = buildFilename(
      tab,
      'full-page-photo',
      format === 'jpeg' ? 'jpg' : 'png'
    );
    const job: CaptureJob = {
      kind: 'full-photo',
      tabId: tab.id,
      startedAt: Date.now(),
      done: 0,
      total: totalTiles,
    };
    this.jobs.beginCapture(job);

    try {
      await this.dependencies.sendOffscreen({
        type: 'prepare-stitch',
        width: metrics.width,
        height: metrics.height,
        viewportWidth: metrics.viewportWidth,
        viewportHeight: metrics.viewportHeight,
        format,
        quality: clampQuality(options.quality),
        filename,
      });

      let index = 0;
      for (const y of verticalPositions) {
        for (const x of horizontalPositions) {
          const scrolled = await this.dependencies.sendContent(tab.id, {
            type: 'capture-scroll',
            x,
            y,
            hideFixed: index > 0,
          });
          const dataUrl = await this.captureVisibleFrame(tab, options);
          const scrolledMetrics = scrolled.metrics as PageMetrics;
          await this.dependencies.sendOffscreen({
            type: 'add-stitch-frame',
            dataUrl,
            x: scrolledMetrics.x,
            y: scrolledMetrics.y,
          });
          index += 1;
          this.jobs.updateCapture(index);
        }
      }

      const result = (await this.dependencies.sendOffscreen({
        type: 'finish-stitch',
      })) as unknown as StitchResult;
      const downloadId = await this.dependencies.downloadObjectUrl(
        String(result.objectUrl),
        filename
      );
      return {
        ...result,
        objectUrl: undefined,
        downloadId,
        message: `Full-page screenshot saved to Downloads (${result.width}×${result.height})`,
      };
    } catch (error) {
      await this.dependencies
        .sendOffscreen({ type: 'cancel-stitch' })
        .catch(() => undefined);
      throw error;
    } finally {
      await this.dependencies
        .sendContent(tab.id, { type: 'capture-restore' })
        .catch(() => undefined);
      this.jobs.finishCapture();
    }
  }

  private async captureVisibleFrame(
    tab: BrowserTabLike,
    options: ImageOptions
  ): Promise<string> {
    await this.dependencies.assertTabStillActive(tab.id);
    await this.rateLimiter.wait();

    const format = options.format === 'jpeg' ? 'jpeg' : 'png';
    const imageDetails: { format: 'png' | 'jpeg'; quality?: number } = {
      format,
    };
    if (format === 'jpeg')
      imageDetails.quality = Math.round(clampQuality(options.quality) * 100);

    let dataUrl: string;
    try {
      dataUrl = await this.dependencies.captureVisibleTab(
        tab.windowId,
        imageDetails
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`The browser refused to capture this tab: ${message}`, {
        cause: error,
      });
    }
    this.rateLimiter.mark();
    return dataUrl;
  }
}

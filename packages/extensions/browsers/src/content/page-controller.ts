import type { PageMetrics } from "../shared/types";

export interface Point {
  x: number;
  y: number;
}

export interface PageControllerHost {
  metrics(): PageMetrics;
  scrollTo(x: number, y: number): void;
  suppressSmoothScrolling(): void;
  restoreSmoothScrolling(): void;
  hideRepeatedFixedElements(): number;
  restoreRepeatedFixedElements(): void;
  hiddenFixedCount(): number;
  settleAfterScroll(delay?: number): Promise<void>;
  sleep(milliseconds: number): Promise<void>;
}

export class PageCaptureController {
  private captureOriginalScroll: Point | null = null;
  private scanOriginalScroll: Point | null = null;

  constructor(private readonly host: PageControllerHost) {}

  async prepareCapture(): Promise<{ metrics: PageMetrics }> {
    const metrics = this.host.metrics();
    this.captureOriginalScroll = { x: metrics.x, y: metrics.y };
    this.host.restoreRepeatedFixedElements();
    this.host.suppressSmoothScrolling();
    return { metrics };
  }

  async warmCapture(): Promise<{
    metrics: PageMetrics;
    warmedPositions: number;
  }> {
    const start = this.captureOriginalScroll || this.currentPoint();
    const firstMetrics = this.host.metrics();
    const step = Math.max(240, Math.floor(firstMetrics.viewportHeight * 0.85));
    const positions: number[] = [];

    for (let y = 0; y < firstMetrics.maxY; y += step) positions.push(y);
    if (
      !positions.length ||
      positions[positions.length - 1] !== firstMetrics.maxY
    ) {
      positions.push(firstMetrics.maxY);
    }

    const limitedPositions = positions.slice(0, 120);
    for (const y of limitedPositions) {
      this.host.scrollTo(0, y);
      await this.host.sleep(110);
    }

    this.host.scrollTo(start.x, start.y);
    await this.host.settleAfterScroll(180);
    return {
      metrics: this.host.metrics(),
      warmedPositions: limitedPositions.length,
    };
  }

  async scrollForCapture(message: {
    x?: number;
    y?: number;
    hideFixed?: boolean;
  }): Promise<{ metrics: PageMetrics; hiddenFixedElements: number }> {
    this.host.scrollTo(message.x || 0, message.y || 0);
    if (message.hideFixed) this.host.hideRepeatedFixedElements();
    await this.host.settleAfterScroll();
    return {
      metrics: this.host.metrics(),
      hiddenFixedElements: this.host.hiddenFixedCount(),
    };
  }

  async restoreCapture(): Promise<{ metrics: PageMetrics }> {
    this.host.restoreRepeatedFixedElements();
    if (this.captureOriginalScroll) {
      this.host.scrollTo(
        this.captureOriginalScroll.x,
        this.captureOriginalScroll.y,
      );
    }
    this.host.restoreSmoothScrolling();
    this.captureOriginalScroll = null;
    await this.host.settleAfterScroll(20);
    return { metrics: this.host.metrics() };
  }

  async prepareVideoScan(): Promise<{ metrics: PageMetrics }> {
    const metrics = this.host.metrics();
    this.scanOriginalScroll = { x: metrics.x, y: metrics.y };
    this.host.suppressSmoothScrolling();
    this.host.scrollTo(0, 0);
    await this.host.settleAfterScroll(350);
    return { metrics: this.host.metrics() };
  }

  async scrollVideoScan(message: {
    x?: number;
    y?: number;
  }): Promise<{ metrics: PageMetrics }> {
    this.host.scrollTo(message.x || 0, message.y || 0);
    await this.host.sleep(20);
    return { metrics: this.host.metrics() };
  }

  async restoreVideoScan(): Promise<{ metrics: PageMetrics }> {
    if (this.scanOriginalScroll) {
      this.host.scrollTo(this.scanOriginalScroll.x, this.scanOriginalScroll.y);
    }
    this.host.restoreSmoothScrolling();
    this.scanOriginalScroll = null;
    await this.host.settleAfterScroll(20);
    return { metrics: this.host.metrics() };
  }

  private currentPoint(): Point {
    const metrics = this.host.metrics();
    return { x: metrics.x, y: metrics.y };
  }
}

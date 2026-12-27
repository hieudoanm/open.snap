import { buildFilename, clampScanSpeed } from '../shared/capture-utils';
import type {
  BrowserTabLike,
  RecordingJob,
  RecordingResult,
  VideoMode,
  VideoOptions,
} from '../shared/types';
import { JobTracker } from './jobs';

export const MAX_SCAN_DURATION_MS = 5 * 60 * 1000;

export interface VideoDependencies {
  getActiveTab(): Promise<BrowserTabLike>;
  assertTabStillActive(tabId: number): Promise<BrowserTabLike>;
  ensureOffscreen(): Promise<void>;
  getMediaStreamId(tabId: number): Promise<string>;
  sendOffscreen(
    message: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
  injectContent(tabId: number): Promise<void>;
  sendContent(
    tabId: number,
    message: Record<string, unknown>
  ): Promise<Record<string, unknown>>;
  downloadObjectUrl(objectUrl: string, filename: string): Promise<number>;
  persistRecordingJob(job: RecordingJob | null): Promise<void>;
  updateRecordingBadge(recording: boolean): Promise<void>;
  randomId(): string;
  now(): number;
  sleep(milliseconds: number): Promise<void>;
}

const defaultSleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export class VideoOrchestrator {
  private startingVideo = false;

  constructor(
    private readonly dependencies: VideoDependencies,
    private readonly jobs: JobTracker,
    private readonly maxScanDurationMs = MAX_SCAN_DURATION_MS
  ) {}

  async startVideo(
    mode: VideoMode,
    options: VideoOptions
  ): Promise<{ job: RecordingJob; message: string }> {
    if (this.startingVideo) throw new Error('A recording is already starting.');
    this.startingVideo = true;

    try {
      if (this.jobs.capture)
        throw new Error('Wait for the screenshot capture to finish first.');
      if (this.jobs.recording)
        throw new Error('A recording is already in progress.');

      const tab = await this.dependencies.getActiveTab();
      await this.dependencies.ensureOffscreen();

      let streamId: string;
      try {
        streamId = await this.dependencies.getMediaStreamId(tab.id);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`This tab cannot be recorded: ${message}`);
      }

      const filename = buildFilename(
        tab,
        mode === 'full' ? 'full-page-video' : 'visible-video',
        'webm'
      );
      const started = await this.dependencies.sendOffscreen({
        type: 'start-recording',
        streamId,
        filename,
        videoBitsPerSecond: options.videoBitsPerSecond,
      });

      const job: RecordingJob = {
        id: this.dependencies.randomId(),
        mode: mode === 'full' ? 'full' : 'visible',
        tabId: tab.id,
        title: tab.title || 'page',
        startedAt: this.dependencies.now(),
        scanSpeed: clampScanSpeed(options.scanSpeed),
        mimeType: String(started.mimeType || 'video/webm'),
        filename,
      };
      this.jobs.beginRecording(job);
      await this.dependencies.persistRecordingJob(job);
      await this.dependencies.updateRecordingBadge(true);

      if (job.mode === 'full') void this.runFullVideoScan({ ...job });

      return {
        job,
        message:
          job.mode === 'full'
            ? 'Full-page recording started'
            : 'Tab recording started',
      };
    } finally {
      this.startingVideo = false;
    }
  }

  async stopVideoRecording(
    expectedId?: string,
    cause?: Error
  ): Promise<RecordingResult & { message: string; alreadyStopped?: boolean }> {
    const current = this.jobs.recording;
    if (!current) throw new Error('No recording is in progress.');
    if (expectedId && current.id !== expectedId) {
      return {
        bytes: 0,
        mimeType: current.mimeType || 'video/webm',
        alreadyStopped: true,
        message: 'The requested recording is no longer active',
      };
    }
    const job = this.jobs.finishRecording() || current;

    await this.dependencies.persistRecordingJob(null);
    await this.dependencies.updateRecordingBadge(false);

    let result: Record<string, unknown> | null = null;
    let recordingError: unknown = null;
    try {
      result = await this.dependencies.sendOffscreen({
        type: 'stop-recording',
      });
    } catch (error) {
      recordingError = error;
    }

    if (job.mode === 'full') {
      await this.dependencies
        .sendContent(job.tabId, { type: 'video-scan-restore' })
        .catch(() => undefined);
    }

    if (recordingError) throw recordingError;
    const downloadId = result?.objectUrl
      ? await this.dependencies.downloadObjectUrl(
          String(result.objectUrl),
          String(result.filename || job.filename)
        )
      : undefined;
    const suffix = cause ? ` after an interruption: ${cause.message}` : '';
    return {
      bytes: Number(result?.bytes || 0),
      mimeType: String(result?.mimeType || 'video/webm'),
      filename: String(result?.filename || job.filename),
      downloadId,
      message: `${String(result?.message || 'Recording saved to Downloads')}${suffix}`,
    };
  }

  async finishExternallyEndedRecording(message: {
    error?: string;
    result?: RecordingResult;
  }): Promise<RecordingResult> {
    const job = this.jobs.finishRecording();
    await this.dependencies.persistRecordingJob(null);
    await this.dependencies.updateRecordingBadge(false);

    if (job?.mode === 'full') {
      await this.dependencies
        .sendContent(job.tabId, { type: 'video-scan-restore' })
        .catch(() => undefined);
    }
    if (message.error) throw new Error(message.error);

    const result = message.result || {
      bytes: 0,
      mimeType: 'video/webm',
      filename: job?.filename || 'open-snap-recording.webm',
    };
    const downloadId = result.objectUrl
      ? await this.dependencies.downloadObjectUrl(
          result.objectUrl,
          result.filename || job?.filename || 'open-snap-recording.webm'
        )
      : undefined;
    return { ...result, objectUrl: undefined, downloadId };
  }

  private async runFullVideoScan(job: RecordingJob): Promise<void> {
    try {
      await this.dependencies.injectContent(job.tabId);
      const prepared = await this.dependencies.sendContent(job.tabId, {
        type: 'video-scan-prepare',
      });
      const metrics = prepared.metrics as { maxY: number };
      let maxY = metrics.maxY;
      let y = 0;
      const stepMs = 50;
      const scanStartedAt = this.dependencies.now();
      const deadline = scanStartedAt + this.maxScanDurationMs;

      while (y < maxY && this.dependencies.now() < deadline) {
        if (!this.jobs.matchesRecording(job.id)) return;
        await this.dependencies.assertTabStillActive(job.tabId);
        const elapsedSeconds = (this.dependencies.now() - scanStartedAt) / 1000;
        y = Math.min(maxY, elapsedSeconds * job.scanSpeed);
        const scrolled = await this.dependencies.sendContent(job.tabId, {
          type: 'video-scan-scroll',
          x: 0,
          y,
        });
        const scrolledMetrics = scrolled.metrics as { maxY: number };
        maxY = Math.max(maxY, scrolledMetrics.maxY);
        await this.dependencies.sleep(stepMs);
      }

      await this.dependencies.sleep(450);
      if (this.jobs.matchesRecording(job.id))
        await this.stopVideoRecording(job.id);
    } catch (error) {
      if (this.jobs.matchesRecording(job.id)) {
        await this.stopVideoRecording(
          job.id,
          error instanceof Error ? error : new Error(String(error))
        );
      }
    }
  }
}

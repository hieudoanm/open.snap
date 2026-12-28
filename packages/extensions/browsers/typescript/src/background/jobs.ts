import type { CaptureJob, RecordingJob } from '../shared/types';

export class JobTracker {
  private captureJob: CaptureJob | null = null;
  private recordingJob: RecordingJob | null = null;

  assertIdleForCapture(): void {
    if (this.captureJob) throw new Error('Another capture is already running.');
    if (this.recordingJob)
      throw new Error('Stop the active recording before taking a screenshot.');
  }

  beginCapture(job: CaptureJob): void {
    this.assertIdleForCapture();
    this.captureJob = job;
  }

  updateCapture(done: number): void {
    if (this.captureJob) this.captureJob.done = done;
  }

  finishCapture(): void {
    this.captureJob = null;
  }

  beginRecording(job: RecordingJob): void {
    if (this.captureJob)
      throw new Error('Wait for the screenshot capture to finish first.');
    if (this.recordingJob)
      throw new Error('A recording is already in progress.');
    this.recordingJob = job;
  }

  finishRecording(): RecordingJob | null {
    const job = this.recordingJob;
    this.recordingJob = null;
    return job;
  }

  restoreRecording(job: RecordingJob): void {
    this.recordingJob = job;
  }

  matchesRecording(id: string): boolean {
    return this.recordingJob?.id === id;
  }

  get capture(): CaptureJob | null {
    return this.captureJob ? { ...this.captureJob } : null;
  }

  get recording(): RecordingJob | null {
    return this.recordingJob ? { ...this.recordingJob } : null;
  }
}

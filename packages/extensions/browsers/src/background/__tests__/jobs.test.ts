import { describe, expect, it } from 'vitest';
import { JobTracker } from '../jobs';
import type { CaptureJob, RecordingJob } from '../../shared/types';

const captureJob: CaptureJob = {
  kind: 'full-photo',
  tabId: 1,
  startedAt: 1,
  done: 0,
  total: 4,
};
const recordingJob: RecordingJob = {
  id: 'rec-1',
  mode: 'visible',
  tabId: 1,
  title: 't',
  startedAt: 1,
  scanSpeed: 650,
  filename: 'f.webm',
};

describe('JobTracker', () => {
  it('starts idle and exposes null getters', () => {
    const jobs = new JobTracker();
    expect(jobs.capture).toBeNull();
    expect(jobs.recording).toBeNull();
    expect(jobs.matchesRecording('x')).toBe(false);
  });

  it('runs a capture job lifecycle', () => {
    const jobs = new JobTracker();
    jobs.beginCapture(captureJob);
    expect(jobs.capture).toEqual({ ...captureJob });
    jobs.updateCapture(3);
    expect(jobs.capture?.done).toBe(3);
    jobs.finishCapture();
    expect(jobs.capture).toBeNull();
  });

  it('rejects a second capture while busy', () => {
    const jobs = new JobTracker();
    jobs.beginCapture(captureJob);
    expect(() => jobs.assertIdleForCapture()).toThrow('already running');
    expect(() => jobs.beginCapture(captureJob)).toThrow('already running');
    jobs.finishCapture();
    jobs.assertIdleForCapture();
  });

  it('rejects capture while recording and vice versa', () => {
    const jobs = new JobTracker();
    jobs.beginRecording(recordingJob);
    expect(() => jobs.assertIdleForCapture()).toThrow(
      'Stop the active recording'
    );
    expect(() => jobs.beginRecording(recordingJob)).toThrow(
      'already in progress'
    );
    jobs.finishRecording();
    jobs.beginCapture(captureJob);
    expect(() => jobs.beginRecording(recordingJob)).toThrow(
      'screenshot capture to finish'
    );
    jobs.finishCapture();
  });

  it('tracks recording state, restore and match', () => {
    const jobs = new JobTracker();
    jobs.restoreRecording(recordingJob);
    expect(jobs.recording).toEqual({ ...recordingJob });
    expect(jobs.matchesRecording('rec-1')).toBe(true);
    expect(jobs.matchesRecording('other')).toBe(false);
    expect(jobs.finishRecording()).toEqual({ ...recordingJob });
    expect(jobs.finishRecording()).toBeNull();
    expect(jobs.recording).toBeNull();
  });

  it('updateCapture is a no-op without a capture job', () => {
    const jobs = new JobTracker();
    jobs.updateCapture(5);
    expect(jobs.capture).toBeNull();
  });
});

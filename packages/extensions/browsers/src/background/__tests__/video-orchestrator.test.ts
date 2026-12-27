import { describe, expect, it, vi } from 'vitest';
import {
  MAX_SCAN_DURATION_MS,
  VideoOrchestrator,
  type VideoDependencies,
} from '../video-orchestrator';
import { JobTracker } from '../jobs';
import type { RecordingJob } from '../../shared/types';

const TAB = { id: 5, windowId: 2, title: 'Video Page' };

function makeDeps(
  overrides: Partial<VideoDependencies> = {}
): VideoDependencies {
  return {
    getActiveTab: vi.fn(async () => TAB) as never,
    assertTabStillActive: vi.fn(async () => TAB) as never,
    ensureOffscreen: vi.fn(async () => undefined) as never,
    getMediaStreamId: vi.fn(async () => 'stream-1') as never,
    sendOffscreen: vi.fn(async () => ({
      mimeType: 'video/webm',
      objectUrl: 'blob:rec',
    })) as never,
    injectContent: vi.fn(async () => undefined) as never,
    sendContent: vi.fn(async () => ({ metrics: { maxY: 0 } })) as never,
    downloadObjectUrl: vi.fn(async () => 77) as never,
    persistRecordingJob: vi.fn(async () => undefined) as never,
    updateRecordingBadge: vi.fn(async () => undefined) as never,
    randomId: vi.fn(() => 'job-1') as never,
    now: vi.fn(() => 1000) as never,
    sleep: vi.fn(async () => undefined) as never,
    ...overrides,
  };
}

function makeOrchestrator(deps: VideoDependencies, maxScanMs = 50) {
  const jobs = new JobTracker();
  return { orchestrator: new VideoOrchestrator(deps, jobs, maxScanMs), jobs };
}

describe('VideoOrchestrator.startVideo', () => {
  it('starts a visible recording and persists state', async () => {
    const deps = makeDeps();
    const { orchestrator, jobs } = makeOrchestrator(deps);
    const { job, message } = await orchestrator.startVideo('visible', {
      scanSpeed: 900,
    });

    expect(message).toBe('Tab recording started');
    expect(job).toMatchObject({
      id: 'job-1',
      mode: 'visible',
      tabId: 5,
      title: 'Video Page',
      scanSpeed: 900,
      mimeType: 'video/webm',
      filename: expect.stringContaining('visible-video'),
    });
    expect(jobs.recording?.id).toBe('job-1');
    expect(deps.persistRecordingJob).toHaveBeenCalledWith(job);
    expect(deps.updateRecordingBadge).toHaveBeenCalledWith(true);
    expect(deps.sendOffscreen).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'start-recording', streamId: 'stream-1' })
    );
  });

  it('starts a full recording and kicks off the scan', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    const { job, message } = await orchestrator.startVideo('full', {});

    expect(message).toBe('Full-page recording started');
    expect(job.mode).toBe('full');
    expect(job.scanSpeed).toBe(650);
    expect(deps.injectContent).toHaveBeenCalledWith(5);
    await vi.waitFor(() =>
      expect(deps.sendContent).toHaveBeenCalledWith(5, {
        type: 'video-scan-prepare',
      })
    );
  });

  it('rejects while starting, capturing or already recording', async () => {
    const deps = makeDeps();
    const { orchestrator, jobs } = makeOrchestrator(deps);

    // concurrent start
    const first = orchestrator.startVideo('visible', {});
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'already starting'
    );
    await first;

    // recording in progress
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'already in progress'
    );
    jobs.finishRecording();

    // capture in progress
    jobs.beginCapture({
      kind: 'full-photo',
      tabId: 1,
      startedAt: 1,
      done: 0,
      total: 1,
    });
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'screenshot capture'
    );
    jobs.finishCapture();
  });

  it('wraps getMediaStreamId failures', async () => {
    const deps = makeDeps({
      getMediaStreamId: vi.fn(async () => {
        throw new Error('no tabCapture');
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'This tab cannot be recorded: no tabCapture'
    );
  });

  it('stringifies non-Error stream failures', async () => {
    const deps = makeDeps({
      getMediaStreamId: vi.fn(async () => {
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        throw 'denied';
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'denied'
    );
  });

  it('resets the starting flag after a failure', async () => {
    const deps = makeDeps({
      getActiveTab: vi.fn(async () =>
        Promise.reject(new Error('no tab'))
      ) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.startVideo('visible', {})).rejects.toThrow(
      'no tab'
    );
    deps.getActiveTab = vi.fn(async () => TAB) as never;
    await expect(orchestrator.startVideo('visible', {})).resolves.toBeDefined();
  });
});

describe('VideoOrchestrator.stopVideoRecording', () => {
  async function startedRecording(deps = makeDeps()) {
    const { orchestrator, jobs } = makeOrchestrator(deps);
    await orchestrator.startVideo('visible', {});
    return { orchestrator, jobs };
  }

  it('stops the active recording and downloads the result', async () => {
    const deps = makeDeps();
    const { orchestrator } = await startedRecording(deps);
    const result = await orchestrator.stopVideoRecording();

    expect(result.downloadId).toBe(77);
    expect(result.bytes).toBe(0);
    expect(result.mimeType).toBe('video/webm');
    expect(result.message).toContain('Recording saved');
    expect(deps.persistRecordingJob).toHaveBeenCalledWith(null);
    expect(deps.updateRecordingBadge).toHaveBeenCalledWith(false);
    expect(deps.sendOffscreen).toHaveBeenCalledWith({ type: 'stop-recording' });
  });

  it('includes interruption cause in the message', async () => {
    const deps = makeDeps();
    const { orchestrator } = await startedRecording(deps);
    const result = await orchestrator.stopVideoRecording(
      undefined,
      new Error('tab closed')
    );
    expect(result.message).toContain('after an interruption: tab closed');
  });

  it('returns alreadyStopped for a mismatched id', async () => {
    const deps = makeDeps();
    const { orchestrator } = await startedRecording(deps);
    const result = await orchestrator.stopVideoRecording('other-id');
    expect(result.alreadyStopped).toBe(true);
    expect(result.bytes).toBe(0);
    // job still active
    const again = await orchestrator.stopVideoRecording();
    expect(again.alreadyStopped).toBeUndefined();
  });

  it('throws when nothing is recording', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    await expect(orchestrator.stopVideoRecording()).rejects.toThrow(
      'No recording is in progress.'
    );
  });

  it('rethrows offscreen stop errors', async () => {
    const deps = makeDeps({
      sendOffscreen: vi.fn(async (message: Record<string, unknown>) => {
        if (message.type === 'stop-recording') throw new Error('recorder died');
        return { mimeType: 'video/webm' };
      }) as never,
    });
    const { orchestrator } = await startedRecording(deps);
    await expect(orchestrator.stopVideoRecording()).rejects.toThrow(
      'recorder died'
    );
  });

  it('handles stop results without an object url', async () => {
    const deps = makeDeps({
      sendOffscreen: vi.fn(async (message: Record<string, unknown>) => {
        if (message.type === 'stop-recording') {
          return {
            bytes: 1234,
            mimeType: 'video/webm;codecs=vp9',
            message: 'Custom saved',
            filename: 'custom.webm',
          };
        }
        return { mimeType: 'video/webm' };
      }) as never,
    });
    const { orchestrator } = await startedRecording(deps);
    const result = await orchestrator.stopVideoRecording();
    expect(result.downloadId).toBeUndefined();
    expect(result.bytes).toBe(1234);
    expect(result.message).toBe('Custom saved');
    expect(result.filename).toBe('custom.webm');
  });

  it('restores the page for full recordings on stop', async () => {
    const deps = makeDeps();
    const { orchestrator, jobs } = makeOrchestrator(deps, MAX_SCAN_DURATION_MS);
    await orchestrator.startVideo('full', {});
    const job = jobs.recording as RecordingJob;
    await orchestrator.stopVideoRecording(job.id);
    expect(deps.sendContent).toHaveBeenCalledWith(5, {
      type: 'video-scan-restore',
    });
  });
});

describe('VideoOrchestrator.finishExternallyEndedRecording', () => {
  it('finishes with a provided result and downloads it', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    await orchestrator.startVideo('visible', {});
    const result = await orchestrator.finishExternallyEndedRecording({
      result: {
        objectUrl: 'blob:ext',
        filename: 'ext.webm',
        bytes: 55,
        mimeType: 'video/webm',
      },
    });
    expect(result.downloadId).toBe(77);
    expect(result.objectUrl).toBeUndefined();
    expect(result.filename).toBe('ext.webm');
    expect(deps.downloadObjectUrl).toHaveBeenCalledWith('blob:ext', 'ext.webm');
  });

  it('throws the provided error', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    await orchestrator.startVideo('visible', {});
    await expect(
      orchestrator.finishExternallyEndedRecording({ error: 'recorder crashed' })
    ).rejects.toThrow('recorder crashed');
  });

  it('works without an active job', async () => {
    const deps = makeDeps();
    const { orchestrator } = makeOrchestrator(deps);
    const result = await orchestrator.finishExternallyEndedRecording({});
    expect(result.filename).toBe('open-snap-recording.webm');
    expect(result.bytes).toBe(0);
  });
});

describe('full-page scan loop', () => {
  it('scrolls until maxY then stops the recording', async () => {
    let now = 1000;
    let prepareDone = false;
    const deps = makeDeps({
      now: vi.fn(() => now) as never,
      sendContent: vi.fn(
        async (_t: number, message: Record<string, unknown>) => {
          if (message.type === 'video-scan-prepare') {
            prepareDone = true;
            return { metrics: { maxY: 100 } };
          }
          if (message.type === 'video-scan-scroll') {
            now += 200; // 0.2s * 650px/s => y grows past maxY quickly
            return { metrics: { maxY: 100 } };
          }
          return {};
        }
      ) as never,
      sleep: vi.fn(async () => undefined) as never,
    });
    const { orchestrator } = makeOrchestrator(deps, 60_000);
    await orchestrator.startVideo('full', { scanSpeed: 650 });

    await vi.waitFor(
      () =>
        expect(deps.sendOffscreen).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'stop-recording' })
        ),
      { timeout: 3000 }
    );
    expect(prepareDone).toBe(true);
  });

  it('stops early when the recording no longer matches', async () => {
    const deps = makeDeps({
      sendContent: vi.fn(async () => ({
        metrics: { maxY: 1_000_000 },
      })) as never,
    });
    const { orchestrator, jobs } = makeOrchestrator(deps, 60_000);
    await orchestrator.startVideo('full', {});
    jobs.finishRecording(); // simulate external stop
    await new Promise((resolve) => setTimeout(resolve, 50));
    const scrollCalls = (
      deps.sendContent as ReturnType<typeof vi.fn>
    ).mock.calls.filter(
      ([, m]) => (m as { type: string }).type === 'video-scan-scroll'
    );
    expect(scrollCalls.length).toBeLessThanOrEqual(1);
  });

  it('handles scan errors by stopping with a cause', async () => {
    const deps = makeDeps({
      injectContent: vi.fn(async () => {
        throw new Error('cannot inject');
      }) as never,
    });
    const { orchestrator } = makeOrchestrator(deps);
    await orchestrator.startVideo('full', {});
    await vi.waitFor(() =>
      expect(deps.persistRecordingJob).toHaveBeenCalledWith(null)
    );
  });
});

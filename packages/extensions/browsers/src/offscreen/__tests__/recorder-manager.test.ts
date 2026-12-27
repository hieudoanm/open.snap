import { describe, expect, it, vi } from 'vitest';
import {
  RecorderManager,
  type RecorderHost,
  type RecorderLike,
  type RecorderStream,
  type RecorderTrack,
} from '../recorder-manager';

interface FakeTrack extends RecorderTrack {
  stopped: boolean;
  fireEnded: () => void;
}

function makeTrack(): FakeTrack {
  const listeners = new Map<string, () => void>();
  return {
    stopped: false,
    stop() {
      this.stopped = true;
    },
    addEventListener: vi.fn((type: string, listener: () => void) => {
      listeners.set(type, listener);
    }),
    fireEnded: () => listeners.get('ended')?.(),
  };
}

function makeStream(audioCount = 1, videoCount = 1) {
  const tracks: FakeTrack[] = [];
  const audio: FakeTrack[] = [];
  const video: FakeTrack[] = [];
  for (let i = 0; i < audioCount; i++) audio.push(makeTrack());
  for (let i = 0; i < videoCount; i++) video.push(makeTrack());
  tracks.push(...audio, ...video);
  const stream: RecorderStream = {
    getTracks: () => tracks,
    getAudioTracks: () => audio,
    getVideoTracks: () => video,
  };
  return { stream, tracks, audio, video };
}

function makeRecorder(): RecorderLike & {
  emitData: (size: number) => void;
  emitStop: () => void;
  emitError: (e?: Error) => void;
} {
  const recorder: RecorderLike & {
    emitData: (size: number) => void;
    emitStop: () => void;
    emitError: (e?: Error) => void;
  } = {
    mimeType: 'video/webm;codecs=vp9,opus',
    state: 'inactive',
    ondataavailable: null,
    onstop: null,
    onerror: null,
    start: vi.fn(function (this: RecorderLike) {
      recorder.state = 'recording';
    }),
    // MediaRecorder.onstop is always asynchronous; defer to match
    stop: vi.fn(function (this: RecorderLike) {
      recorder.state = 'inactive';
      queueMicrotask(() => recorder.onstop?.());
    }),
    emitData: (size) =>
      recorder.ondataavailable?.({ data: new Blob(['x'.repeat(size)]) }),
    emitStop: () => recorder.onstop?.(),
    emitError: (e) => recorder.onerror?.({ error: e }),
  };
  return recorder;
}

function makeHost(overrides: Partial<RecorderHost> = {}) {
  const recorder = makeRecorder();
  const { stream, tracks, audio, video } = makeStream();
  const host: RecorderHost = {
    getUserMedia: vi.fn(async () => stream),
    createRecorder: vi.fn(() => recorder),
    isTypeSupported: vi.fn(() => true),
    connectAudio: vi.fn(() => vi.fn()),
    createDownloadUrl: vi.fn(() => 'blob:video'),
    notifyRecordingEnded: vi.fn(),
    ...overrides,
  };
  return { host, recorder, stream, tracks, audio, video };
}

const makeHostWithTracks = makeHost;

describe('RecorderManager.start', () => {
  it('captures tab media, picks a mime type and starts recording', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    const result = await manager.start({
      streamId: 'sid',
      filename: 'clip.webm',
      videoBitsPerSecond: 4_000_000,
    });

    expect(result.started).toBe(true);
    expect(result.mimeType).toBe('video/webm;codecs=vp9,opus');
    expect(host.getUserMedia).toHaveBeenCalledWith({
      audio: {
        mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: 'sid' },
      },
      video: {
        mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: 'sid' },
      },
    });
    expect(host.connectAudio).toHaveBeenCalled();
    expect(host.createRecorder).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        videoBitsPerSecond: 4_000_000,
        audioBitsPerSecond: 128_000,
        mimeType: 'video/webm;codecs=vp9,opus',
      })
    );
    expect(recorder.start).toHaveBeenCalledWith(1000);
  });

  it('rejects a second recording while active', async () => {
    const { host } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    await expect(manager.start({ streamId: 's' })).rejects.toThrow(
      'already in progress'
    );
  });

  it('allows restart after the recorder goes inactive', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.state = 'inactive';
    await expect(manager.start({ streamId: 's' })).resolves.toBeDefined();
  });

  it('omits mimeType option when none are supported', async () => {
    const { host } = makeHost({ isTypeSupported: vi.fn(() => false) });
    const manager = new RecorderManager(host);
    const result = await manager.start({ streamId: 's' });
    expect(result.mimeType).toBe('video/webm;codecs=vp9,opus'); // recorder.mimeType wins
    const options = (host.createRecorder as ReturnType<typeof vi.fn>).mock
      .calls[0][1];
    expect(options.mimeType).toBeUndefined();
  });

  it('cleans up and rethrows when getUserMedia fails', async () => {
    const { host } = makeHost({
      getUserMedia: vi.fn(async () => Promise.reject(new Error('gum denied'))),
    });
    const manager = new RecorderManager(host);
    await expect(manager.start({ streamId: 's' })).rejects.toThrow(
      'gum denied'
    );
    expect(() => manager.stop()).toThrow('No recording is in progress.');
  });

  it('uses default filename and default bitrate', async () => {
    const { host } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    const options = (host.createRecorder as ReturnType<typeof vi.fn>).mock
      .calls[0][1];
    expect(options.videoBitsPerSecond).toBe(8_000_000);
  });
});

describe('RecorderManager.stop / finalize', () => {
  it('stops the recorder and resolves with the result', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's', filename: 'clip.webm' });
    recorder.emitData(100);
    recorder.emitData(50);

    const stopPromise = manager.stop();
    // stop() triggers recorder.stop() -> onstop -> finalize
    const result = await stopPromise;
    expect(result.bytes).toBe(150);
    expect(result.filename).toBe('clip.webm');
    expect(result.mimeType).toBe('video/webm;codecs=vp9,opus');
    expect(result.objectUrl).toBe('blob:video');
    expect(result.message).toBe('Recording saved to Downloads');
  });

  it('rejects a second stop once the recorder is inactive', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.emitData(10);
    const p1 = manager.stop();
    expect(() => manager.stop()).toThrow('No recording is in progress.');
    await p1;
  });

  it('throws when nothing is recording', () => {
    const { host } = makeHost();
    const manager = new RecorderManager(host);
    expect(() => manager.stop()).toThrow('No recording is in progress.');
  });

  it('rejects when the recording has no media data', async () => {
    const { host } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    const promise = manager.stop();
    await expect(promise).rejects.toThrow('did not contain any media data');
  });

  it('notifies externally when stopped without a pending stop', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.emitData(10);
    recorder.emitStop();
    await vi.waitFor(() =>
      expect(host.notifyRecordingEnded).toHaveBeenCalledWith(
        expect.objectContaining({
          result: expect.objectContaining({ bytes: 10 }),
        })
      )
    );
  });
});

describe('RecorderManager error paths', () => {
  it('notifies and cleans up on recorder error without pending stop', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.emitError(new Error('encode failed'));
    expect(host.notifyRecordingEnded).toHaveBeenCalledWith({
      error: 'encode failed',
    });
    // recorder cleared: stop now throws
    expect(() => manager.stop()).toThrow('No recording is in progress.');
  });

  it('rejects a pending stop on recorder error', async () => {
    const { host, recorder } = makeHost();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.emitData(5);
    const promise = manager.stop();
    recorder.emitError(new Error('boom'));
    await expect(promise).rejects.toThrow('boom');
  });

  it('stops recording when the video track ends', async () => {
    const { host, recorder, video } = makeHostWithTracks();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.emitData(5);

    const track = video[0] as RecorderTrack & { fireEnded: () => void };
    track.fireEnded();
    expect(recorder.stop).toHaveBeenCalled();
  });

  it('does not stop on track end when recorder is inactive', async () => {
    const { host, recorder, video } = makeHostWithTracks();
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    recorder.state = 'inactive';
    (video[0] as RecorderTrack & { fireEnded: () => void }).fireEnded();
    expect(recorder.stop).not.toHaveBeenCalled();
  });

  it('disconnects audio and stops tracks after finalize', async () => {
    const disconnect = vi.fn();
    const { host, tracks } = makeHost({
      connectAudio: vi.fn(() => disconnect),
    });
    const manager = new RecorderManager(host);
    await manager.start({ streamId: 's' });
    const stopPromise = manager.stop();
    await expect(stopPromise).rejects.toThrow('did not contain any media data');
    expect(disconnect).toHaveBeenCalled();
    expect(tracks.every((t) => (t as { stopped?: boolean }).stopped)).toBe(
      true
    );
  });
});

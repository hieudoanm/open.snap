import type { RecordingResult } from "../shared/types";

export interface RecorderTrack {
  stop(): void;
  addEventListener?(type: "ended", listener: () => void): void;
}

export interface RecorderStream {
  getTracks(): RecorderTrack[];
  getAudioTracks(): RecorderTrack[];
  getVideoTracks(): RecorderTrack[];
}

export interface RecorderLike {
  readonly mimeType?: string;
  state: string;
  ondataavailable: ((event: { data?: Blob }) => void) | null;
  onstop: (() => void) | null;
  onerror: ((event: { error?: Error }) => void) | null;
  start(intervalMs?: number): void;
  stop(): void;
}

export interface RecorderHost {
  getUserMedia(constraints: Record<string, unknown>): Promise<RecorderStream>;
  createRecorder(
    stream: RecorderStream,
    options: Record<string, unknown>,
  ): RecorderLike;
  isTypeSupported(mimeType: string): boolean;
  connectAudio(stream: RecorderStream): (() => void) | void;
  createDownloadUrl(blob: Blob): string;
  notifyRecordingEnded(message: {
    result?: RecordingResult;
    error?: string;
  }): void;
}

export class RecorderManager {
  private recorder: RecorderLike | null = null;
  private stream: RecorderStream | null = null;
  private chunks: Blob[] = [];
  private filename = "open-snap-recording.webm";
  private stopPromise: Promise<RecordingResult> | null = null;
  private resolveStop: ((result: RecordingResult) => void) | null = null;
  private rejectStop: ((error: Error) => void) | null = null;
  private disconnectAudio: (() => void) | void = undefined;

  constructor(private readonly host: RecorderHost) {}

  async start(message: {
    streamId: string;
    filename?: string;
    videoBitsPerSecond?: number;
  }): Promise<{ started: true; mimeType: string }> {
    if (this.recorder && this.recorder.state !== "inactive") {
      throw new Error("A recording is already in progress.");
    }

    this.chunks = [];
    this.stopPromise = null;
    this.resolveStop = null;
    this.rejectStop = null;
    this.filename = message.filename || this.filename;
    const constraints = {
      audio: {
        mandatory: {
          chromeMediaSource: "tab",
          chromeMediaSourceId: message.streamId,
        },
      },
      video: {
        mandatory: {
          chromeMediaSource: "tab",
          chromeMediaSourceId: message.streamId,
        },
      },
    };

    try {
      this.stream = await this.host.getUserMedia(constraints);
      if (this.stream.getAudioTracks().length) {
        this.disconnectAudio = this.host.connectAudio(this.stream);
      }

      const mimeType = this.chooseMimeType();
      const options: Record<string, unknown> = {
        videoBitsPerSecond: Number(message.videoBitsPerSecond) || 8_000_000,
        audioBitsPerSecond: 128_000,
      };
      if (mimeType) options.mimeType = mimeType;

      this.recorder = this.host.createRecorder(this.stream, options);
      this.recorder.ondataavailable = (event) => {
        if (event.data?.size) this.chunks.push(event.data);
      };
      this.recorder.onstop = () => {
        void this.finalize();
      };
      this.recorder.onerror = (event) => {
        const error = event.error || new Error("The recorder failed.");
        if (this.rejectStop) this.rejectStop(error);
        else this.host.notifyRecordingEnded({ error: error.message });
        this.cleanup();
      };

      const videoTrack = this.stream.getVideoTracks()[0];
      videoTrack?.addEventListener?.("ended", () => {
        if (this.recorder?.state === "recording") this.recorder.stop();
      });

      this.recorder.start(1000);
      return {
        started: true,
        mimeType: this.recorder.mimeType || mimeType || "video/webm",
      };
    } catch (error) {
      this.cleanup();
      throw error;
    }
  }

  stop(): Promise<RecordingResult> {
    if (!this.recorder || this.recorder.state === "inactive") {
      throw new Error("No recording is in progress.");
    }
    if (this.stopPromise) return this.stopPromise;

    const promise = new Promise<RecordingResult>((resolve, reject) => {
      this.resolveStop = resolve;
      this.rejectStop = reject;
    });
    this.stopPromise = promise;
    this.recorder.stop();
    return promise;
  }

  private chooseMimeType(): string {
    const candidates = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    return candidates.find((type) => this.host.isTypeSupported(type)) || "";
  }

  private async finalize(): Promise<void> {
    const activeRecorder = this.recorder;
    const chunks = this.chunks.slice();
    const filename = this.filename;

    try {
      if (!activeRecorder)
        throw new Error("The recording is no longer available.");
      const type = activeRecorder.mimeType || "video/webm";
      const blob = new Blob(chunks, { type });
      if (!blob.size)
        throw new Error("The recording did not contain any media data.");
      const result: RecordingResult = {
        objectUrl: this.host.createDownloadUrl(blob),
        filename,
        bytes: blob.size,
        mimeType: type,
        message: "Recording saved to Downloads",
      };

      if (this.resolveStop) this.resolveStop(result);
      else this.host.notifyRecordingEnded({ result });
    } catch (error) {
      const normalized =
        error instanceof Error ? error : new Error(String(error));
      if (this.rejectStop) this.rejectStop(normalized);
      else this.host.notifyRecordingEnded({ error: normalized.message });
    } finally {
      this.resolveStop = null;
      this.rejectStop = null;
      this.cleanup();
    }
  }

  private cleanup(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) track.stop();
    }
    if (typeof this.disconnectAudio === "function") this.disconnectAudio();
    this.recorder = null;
    this.stream = null;
    this.disconnectAudio = undefined;
    this.chunks = [];
  }
}

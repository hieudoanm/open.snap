import { RecorderManager } from "../offscreen/recorder-manager";
import type {
  RecorderLike,
  RecorderStream,
} from "../offscreen/recorder-manager";
import { Stitcher } from "../offscreen/stitcher";
import type {
  StitchCanvasLike,
  StitchContextLike,
  StitchImageLike,
} from "../offscreen/stitcher";
import { installRuntimeMessageHandler } from "../shared/messaging";
import type { RecordingResult } from "../shared/types";

function createDownloadUrl(blob: Blob): string {
  const objectUrl = URL.createObjectURL(blob);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  return objectUrl;
}

function loadImage(dataUrl: string): Promise<StitchImageLike> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Could not decode a captured frame."));
    image.src = dataUrl;
  });
}

function contextAdapter(context: CanvasRenderingContext2D): StitchContextLike {
  return {
    get imageSmoothingEnabled() {
      return context.imageSmoothingEnabled;
    },
    set imageSmoothingEnabled(value: boolean) {
      context.imageSmoothingEnabled = value;
    },
    get imageSmoothingQuality() {
      return context.imageSmoothingQuality;
    },
    set imageSmoothingQuality(value: ImageSmoothingQuality) {
      context.imageSmoothingQuality = value;
    },
    get fillStyle() {
      return context.fillStyle;
    },
    set fillStyle(value: string | CanvasGradient | CanvasPattern) {
      context.fillStyle = value;
    },
    fillRect(x, y, width, height) {
      context.fillRect(x, y, width, height);
    },
    drawImage(image, x, y, width, height) {
      context.drawImage(image as CanvasImageSource, x, y, width, height);
    },
  };
}

function createCanvas(): StitchCanvasLike {
  const canvas = document.createElement("canvas");
  return {
    get width() {
      return canvas.width;
    },
    set width(value: number) {
      canvas.width = value;
    },
    get height() {
      return canvas.height;
    },
    set height(value: number) {
      canvas.height = value;
    },
    getContext() {
      const context = canvas.getContext("2d");
      return context ? contextAdapter(context) : null;
    },
    toBlob(type, quality) {
      return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    },
  };
}

const stitcher = new Stitcher({
  createCanvas,
  loadImage,
  createDownloadUrl,
});

function connectAudio(stream: RecorderStream): () => void {
  const mediaStream = stream as unknown as MediaStream;
  const output = new AudioContext();
  const source = output.createMediaStreamSource(mediaStream);
  source.connect(output.destination);
  output.resume().catch(() => undefined);
  return () => {
    source.disconnect();
    output.close().catch(() => undefined);
  };
}

function notifyRecordingEnded(message: {
  result?: RecordingResult;
  error?: string;
}): void {
  window.location.hash = "";
  void chrome.runtime
    .sendMessage({ target: "background", type: "recording-ended", ...message })
    .catch(() => undefined);
}

const recorderManager = new RecorderManager({
  getUserMedia: async (constraints) =>
    navigator.mediaDevices.getUserMedia(
      constraints as unknown as MediaStreamConstraints,
    ) as unknown as RecorderStream,
  createRecorder: (stream, options) =>
    new MediaRecorder(
      stream as unknown as MediaStream,
      options,
    ) as unknown as RecorderLike,
  isTypeSupported: (mimeType) => MediaRecorder.isTypeSupported(mimeType),
  connectAudio,
  createDownloadUrl,
  notifyRecordingEnded,
});

async function blobUrlFromDataUrl(
  message: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await fetch(String(message.dataUrl));
  const blob = await response.blob();
  return {
    objectUrl: createDownloadUrl(blob),
    bytes: blob.size,
    mimeType: blob.type,
  };
}

async function handleOffscreenMessage(
  message: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  switch (message.type) {
    case "prepare-stitch":
      return stitcher.prepare(
        message as {
          width: number;
          height: number;
          viewportWidth: number;
          viewportHeight: number;
          format?: string;
          quality?: number;
        },
      );
    case "add-stitch-frame":
      return stitcher.addFrame(
        message as { dataUrl: string; x?: number; y?: number },
      );
    case "finish-stitch":
      return stitcher.finish();
    case "cancel-stitch":
      return stitcher.cancel();
    case "blob-url-from-data-url":
      return blobUrlFromDataUrl(message);
    case "start-recording": {
      const result = await recorderManager.start(
        message as {
          streamId: string;
          filename?: string;
          videoBitsPerSecond?: number;
        },
      );
      window.location.hash = "recording";
      return result;
    }
    case "stop-recording": {
      const result = await recorderManager.stop();
      window.location.hash = "";
      return result as unknown as Record<string, unknown>;
    }
    default:
      throw new Error(`Unknown offscreen command: ${String(message.type)}`);
  }
}

installRuntimeMessageHandler("offscreen", handleOffscreenMessage);

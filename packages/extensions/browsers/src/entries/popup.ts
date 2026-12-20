import { formatBytes, formatElapsed } from "../shared/capture-utils";
import type {
  CaptureJob,
  ExtensionResponse,
  ImageFormat,
  RecordingJob,
} from "../shared/types";

function required<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing popup element: ${selector}`);
  return element;
}

const elements = {
  visiblePhoto: required<HTMLButtonElement>("#visible-photo"),
  fullPhoto: required<HTMLButtonElement>("#full-photo"),
  visibleVideo: required<HTMLButtonElement>("#visible-video"),
  fullVideo: required<HTMLButtonElement>("#full-video"),
  stopVideo: required<HTMLButtonElement>("#stop-video"),
  imageFormat: required<HTMLSelectElement>("#image-format"),
  jpegQualityRow: required<HTMLDivElement>("#jpeg-quality-row"),
  jpegQuality: required<HTMLInputElement>("#jpeg-quality"),
  warmPage: required<HTMLInputElement>("#warm-page"),
  scanSpeed: required<HTMLInputElement>("#scan-speed"),
  scanSpeedValue: required<HTMLOutputElement>("#scan-speed-value"),
  status: required<HTMLSpanElement>("#status"),
  statusDot: required<HTMLSpanElement>("#status-dot"),
  progressWrap: required<HTMLDivElement>("#progress-wrap"),
  progress: required<HTMLProgressElement>("#progress"),
  progressLabel: required<HTMLSpanElement>("#progress-label"),
};

let popupBusy = false;
let latestRecordingJob: RecordingJob | null = null;
let latestCaptureJob: CaptureJob | null = null;

function sendBackground(
  type: string,
  data: Record<string, unknown> = {},
): Promise<ExtensionResponse> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { target: "background", type, ...data },
      (response?: ExtensionResponse) => {
        const runtimeError = chrome.runtime.lastError;
        if (runtimeError) {
          reject(new Error(runtimeError.message));
          return;
        }
        if (!response?.ok) {
          reject(new Error(response?.error || "The capture failed."));
          return;
        }
        resolve(response);
      },
    );
  });
}

function imageOptions(): {
  format: ImageFormat;
  quality: number;
  warm: boolean;
} {
  const format = elements.imageFormat.value === "jpeg" ? "jpeg" : "png";
  const quality = Number(elements.jpegQuality.value) || 0.92;
  return {
    format,
    quality: Math.min(1, Math.max(0.5, quality)),
    warm: elements.warmPage.checked,
  };
}

function videoOptions(): { scanSpeed: number; videoBitsPerSecond: number } {
  return {
    scanSpeed: Number(elements.scanSpeed.value) || 650,
    videoBitsPerSecond: 8_000_000,
  };
}

function setStatus(text: string, kind = "idle"): void {
  elements.status.textContent = text;
  elements.statusDot.className = `status-dot${kind === "idle" ? "" : ` ${kind}`}`;
}

function renderProgress(): void {
  if (latestCaptureJob?.total) {
    elements.progressWrap.hidden = false;
    elements.progress.max = latestCaptureJob.total;
    elements.progress.value = latestCaptureJob.done || 0;
    elements.progressLabel.textContent = `${latestCaptureJob.done || 0}/${latestCaptureJob.total}`;
    return;
  }
  elements.progressWrap.hidden = true;
  elements.progress.value = 0;
  elements.progressLabel.textContent = "";
}

function renderState(): void {
  renderProgress();
  const recording = Boolean(latestRecordingJob);
  const capturing = Boolean(latestCaptureJob);
  elements.visiblePhoto.disabled = popupBusy || recording || capturing;
  elements.fullPhoto.disabled = popupBusy || recording || capturing;
  elements.visibleVideo.disabled = popupBusy || recording || capturing;
  elements.fullVideo.disabled = popupBusy || recording || capturing;
  elements.stopVideo.hidden = !recording;
  elements.stopVideo.disabled = popupBusy && !recording;

  if (recording && latestRecordingJob) {
    const mode =
      latestRecordingJob.mode === "full" ? "full-page scan" : "visible tab";
    setStatus(
      `Recording ${mode} · ${formatElapsed(latestRecordingJob.startedAt)}`,
      "recording",
    );
  } else if (capturing) {
    setStatus("Capturing and stitching the full page…", "busy");
  } else if (!popupBusy && elements.status.dataset.locked !== "true") {
    setStatus("Ready");
  }
}

async function refreshState(): Promise<void> {
  try {
    const response = await sendBackground("get-state");
    latestRecordingJob = (response.recordingJob as RecordingJob | null) || null;
    latestCaptureJob = (response.captureJob as CaptureJob | null) || null;
    renderState();
  } catch {
    return;
  }
}

async function runAction(
  type: string,
  data: Record<string, unknown>,
  pendingText: string,
): Promise<void> {
  popupBusy = true;
  elements.status.dataset.locked = "true";
  setStatus(pendingText, "busy");
  renderState();
  try {
    const response = await sendBackground(type, data);
    if (type === "start-video") {
      elements.status.dataset.locked = "false";
      await refreshState();
      return;
    }
    const bytes =
      typeof response.bytes === "number" ? response.bytes : undefined;
    const size = bytes ? ` · ${formatBytes(bytes)}` : "";
    setStatus(`${String(response.message || "Saved to Downloads")}${size}`);
    window.setTimeout(() => {
      elements.status.dataset.locked = "false";
      renderState();
    }, 5000);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : String(error), "error");
    window.setTimeout(() => {
      elements.status.dataset.locked = "false";
      renderState();
    }, 7000);
  } finally {
    popupBusy = false;
    renderState();
    void refreshState();
  }
}

elements.visiblePhoto.addEventListener("click", () => {
  void runAction(
    "capture-visible-photo",
    { options: imageOptions() },
    "Capturing the visible part…",
  );
});

elements.fullPhoto.addEventListener("click", () => {
  void runAction(
    "capture-full-photo",
    { options: imageOptions() },
    "Capturing the full page. Keep this tab visible…",
  );
});

elements.visibleVideo.addEventListener("click", () => {
  void runAction(
    "start-video",
    { mode: "visible", options: videoOptions() },
    "Starting tab recording…",
  );
});

elements.fullVideo.addEventListener("click", () => {
  void runAction(
    "start-video",
    { mode: "full", options: videoOptions() },
    "Starting full-page recording…",
  );
});

elements.stopVideo.addEventListener("click", () => {
  void runAction("stop-video", {}, "Stopping recording…");
});

elements.imageFormat.addEventListener("change", () => {
  elements.jpegQualityRow.hidden = elements.imageFormat.value !== "jpeg";
});

elements.scanSpeed.addEventListener("input", () => {
  elements.scanSpeedValue.textContent = `${elements.scanSpeed.value} px/s`;
});

void refreshState();
window.setInterval(() => void refreshState(), 1000);

import { sendRuntimeMessage } from '../shared/messaging';
import { formatBytes, formatElapsed } from '../shared/capture-utils';
import type { CaptureJob, ImageFormat, RecordingJob } from '../shared/types';

export const OPEN_SNAP_WIDGET_ID = 'open-snap-floating-widget';

export interface WidgetController {
  unmount: () => void;
  isMounted: () => boolean;
}

let mountGeneration = 0;

const HUD_STYLES = `
  .widget {
    box-sizing: border-box;
    display: flex;
    align-items: flex-end;
    flex-direction: column;
    width: 44px;
    height: 44px;
    padding: 5px;
    border: 1px solid rgba(22, 223, 255, 0.35);
    border-radius: 999px;
    background: rgba(2, 8, 19, 0.92);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(14px);
    color: #ededed;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }

  .widget.expanded {
    width: max-content;
    min-width: 260px;
    max-width: min(320px, calc(100vw - 40px));
    height: auto;
    padding: 6px;
    border-radius: 18px;
  }

  .launcher {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(22, 223, 255, 0.1);
    color: #16dfff;
    font: 700 15px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    cursor: pointer;
  }

  .widget.expanded .launcher {
    background: rgba(22, 223, 255, 0.18);
    color: #8afaff;
  }

  .panel {
    display: flex;
    align-items: stretch;
    align-self: stretch;
    flex-direction: column;
    gap: 6px;
    margin-top: 6px;
    padding-top: 10px;
    border-top: 1px solid rgba(22, 223, 255, 0.18);
  }

  .panel[hidden] { display: none; }

  .section-label {
    margin: 4px 0 0;
    color: #7d93ad;
    font-size: 9px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .row { display: flex; gap: 6px; }

  .capture {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 7px 8px;
    border: 0;
    border-radius: 10px;
    background: rgba(22, 223, 255, 0.1);
    color: #ededed;
    font: 500 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: nowrap;
    cursor: pointer;
    transition: background 150ms ease, color 150ms ease;
  }

  .capture:hover:not(:disabled) {
    background: rgba(22, 223, 255, 0.2);
    color: #8afaff;
  }

  .capture:disabled { cursor: wait; opacity: 0.55; }

  .capture.video { background: rgba(255, 93, 108, 0.14); }
  .capture.video:hover:not(:disabled) { background: rgba(255, 93, 108, 0.28); color: #ffb3ba; }

  .capture.stop {
    width: 100%;
    background: #d92d20;
    color: #fff;
  }
  .capture.stop:hover:not(:disabled) { background: #ff5d6c; color: #020813; }

  .control-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 24px;
    font-size: 11px;
  }

  .control-row select {
    border: 1px solid rgba(22, 223, 255, 0.25);
    border-radius: 6px;
    background: #020813;
    color: #ededed;
    font: 500 11px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    padding: 3px 6px;
  }

  .control-row input[type="range"] {
    width: 110px;
    accent-color: #008cff;
  }

  .control-row input[type="checkbox"] {
    width: 14px;
    height: 14px;
    margin: 0;
    accent-color: #008cff;
    cursor: pointer;
  }

  .control-row output { color: #7d93ad; font-size: 10px; }

  .status-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 14px;
    margin-top: 2px;
  }

  .status-dot {
    width: 7px;
    height: 7px;
    flex: none;
    border-radius: 999px;
    background: #7d93ad;
  }

  .status-dot.busy { background: #008cff; }
  .status-dot.recording { background: #d92d20; }
  .status-dot.error { background: #ff5d6c; }

  .status {
    margin: 0;
    color: #7d93ad;
    font-size: 10px;
    line-height: 1.4;
  }

  .status.error { color: #ff5d6c; }

  .progress-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .progress-wrap[hidden] { display: none; }

  progress {
    flex: 1;
    height: 6px;
    accent-color: #008cff;
  }

  .progress-label { color: #7d93ad; font-size: 10px; }

  .close {
    position: absolute;
    top: 8px;
    right: 8px;
    display: none;
  }
`;

const button = (
  className: string,
  label: string,
  title: string
): HTMLButtonElement => {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = className;
  element.textContent = label;
  element.title = title;
  element.setAttribute('aria-label', title);
  return element;
};

const controlRow = (label: string, control: HTMLElement): HTMLDivElement => {
  const row = document.createElement('div');
  row.className = 'control-row';
  const text = document.createElement('span');
  text.textContent = label;
  row.append(text, control);
  return row;
};

export const mountSnapWidget = (): WidgetController => {
  const generation = ++mountGeneration;
  document.getElementById(OPEN_SNAP_WIDGET_ID)?.remove();

  const host = document.createElement('div');
  host.id = OPEN_SNAP_WIDGET_ID;
  host.style.cssText = [
    'all: initial',
    'display: block',
    'position: fixed',
    'top: 20px',
    'right: 20px',
    'z-index: 2147483647',
  ].join(';');

  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = HUD_STYLES;

  const widget = document.createElement('div');
  widget.className = 'widget';

  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'launcher';
  launcher.textContent = '☰';
  launcher.setAttribute('aria-label', 'Open Snap capture controls');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.title = 'Open Snap capture controls';

  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.hidden = true;

  // Capture buttons
  const photoLabel = document.createElement('p');
  photoLabel.className = 'section-label';
  photoLabel.textContent = 'Screenshots';
  const photoRow = document.createElement('div');
  photoRow.className = 'row';
  const visiblePhoto = button('capture', '◧ Visible', 'Capture visible part');
  const fullPhoto = button('capture', '◨ Full page', 'Capture full page');
  photoRow.append(visiblePhoto, fullPhoto);

  const videoLabel = document.createElement('p');
  videoLabel.className = 'section-label';
  videoLabel.textContent = 'Scan videos';
  const videoRow = document.createElement('div');
  videoRow.className = 'row';
  const visibleVideo = button(
    'capture video',
    '◉ Visible',
    'Record visible tab'
  );
  const fullVideo = button(
    'capture video',
    '◎ Full page',
    'Record full-page scan'
  );
  videoRow.append(visibleVideo, fullVideo);

  const stopVideo = button(
    'capture stop',
    '■ Stop recording',
    'Stop recording'
  );
  stopVideo.hidden = true;

  // Controls
  const formatSelect = document.createElement('select');
  formatSelect.innerHTML =
    '<option value="png">PNG</option><option value="jpeg">JPEG</option>';
  const formatRow = controlRow('Image format', formatSelect);

  const qualityInput = document.createElement('input');
  qualityInput.type = 'range';
  qualityInput.min = '0.5';
  qualityInput.max = '1';
  qualityInput.step = '0.01';
  qualityInput.value = '0.92';
  const qualityRow = controlRow('JPEG quality', qualityInput);
  qualityRow.hidden = true;

  const warmInput = document.createElement('input');
  warmInput.type = 'checkbox';
  warmInput.checked = true;
  const warmRow = controlRow('Warm lazy content', warmInput);

  const speedInput = document.createElement('input');
  speedInput.type = 'range';
  speedInput.min = '200';
  speedInput.max = '1500';
  speedInput.step = '50';
  speedInput.value = '650';
  const speedValue = document.createElement('output');
  speedValue.textContent = '650 px/s';
  const speedWrap = document.createElement('div');
  speedWrap.style.cssText = 'display:flex;align-items:center;gap:6px';
  speedWrap.append(speedInput, speedValue);
  const speedRow = controlRow('Scan speed', speedWrap);

  // Status + progress
  const statusRow = document.createElement('div');
  statusRow.className = 'status-row';
  const statusDot = document.createElement('span');
  statusDot.className = 'status-dot';
  const status = document.createElement('p');
  status.className = 'status';
  status.setAttribute('role', 'status');
  statusRow.append(statusDot, status);

  const progressWrap = document.createElement('div');
  progressWrap.className = 'progress-wrap';
  progressWrap.hidden = true;
  const progress = document.createElement('progress');
  const progressLabel = document.createElement('span');
  progressLabel.className = 'progress-label';
  progressWrap.append(progress, progressLabel);

  panel.append(
    photoLabel,
    photoRow,
    videoLabel,
    videoRow,
    stopVideo,
    formatRow,
    qualityRow,
    warmRow,
    speedRow,
    statusRow,
    progressWrap
  );
  widget.append(launcher, panel);
  shadow.append(style, widget);

  // ----- behavior -----
  let busy = false;
  let recordingJob: RecordingJob | null = null;
  let captureJob: CaptureJob | null = null;
  let statusLocked = false;
  let disposed = false;
  let pollTimer: number | null = null;

  const setStatus = (text: string, kind = 'idle'): void => {
    status.textContent = text;
    statusDot.className = `status-dot${kind === 'idle' ? '' : ` ${kind}`}`;
    status.classList.toggle('error', kind === 'error');
  };

  const imageOptions = (): {
    format: ImageFormat;
    quality: number;
    warm: boolean;
  } => ({
    format: formatSelect.value === 'jpeg' ? 'jpeg' : 'png',
    quality: Math.min(1, Math.max(0.5, Number(qualityInput.value) || 0.92)),
    warm: warmInput.checked,
  });

  const videoOptions = (): {
    scanSpeed: number;
    videoBitsPerSecond: number;
  } => ({
    scanSpeed: Number(speedInput.value) || 650,
    videoBitsPerSecond: 8_000_000,
  });

  const renderProgress = (): void => {
    if (captureJob?.total) {
      progressWrap.hidden = false;
      progress.max = captureJob.total;
      progress.value = captureJob.done || 0;
      progressLabel.textContent = `${captureJob.done || 0}/${captureJob.total}`;
      return;
    }
    progressWrap.hidden = true;
    progress.value = 0;
    progressLabel.textContent = '';
  };

  const renderState = (): void => {
    renderProgress();
    const recording = Boolean(recordingJob);
    const capturing = Boolean(captureJob);
    const inactive = busy || recording || capturing;
    visiblePhoto.disabled = inactive;
    fullPhoto.disabled = inactive;
    visibleVideo.disabled = inactive;
    fullVideo.disabled = inactive;
    stopVideo.hidden = !recording;
    stopVideo.disabled = busy && !recording;

    if (recording && recordingJob) {
      const mode =
        recordingJob.mode === 'full' ? 'full-page scan' : 'visible tab';
      setStatus(
        `Recording ${mode} · ${formatElapsed(recordingJob.startedAt)}`,
        'recording'
      );
    } else if (capturing) {
      setStatus('Capturing and stitching the full page…', 'busy');
    } else if (!busy && !statusLocked) {
      setStatus('Ready');
    }
  };

  const refreshState = async (): Promise<void> => {
    try {
      const response = await sendRuntimeMessage({
        target: 'background',
        type: 'get-state',
      });
      recordingJob = (response.recordingJob as RecordingJob | null) || null;
      captureJob = (response.captureJob as CaptureJob | null) || null;
      renderState();
    } catch {
      return;
    }
  };

  const runAction = async (
    type: string,
    data: Record<string, unknown>,
    pendingText: string
  ): Promise<void> => {
    busy = true;
    statusLocked = true;
    setStatus(pendingText, 'busy');
    renderState();
    try {
      const response = await sendRuntimeMessage({
        target: 'background',
        type,
        ...data,
      });
      if (type === 'start-video') {
        statusLocked = false;
        await refreshState();
        return;
      }
      const bytes =
        typeof response.bytes === 'number' ? response.bytes : undefined;
      const size = bytes ? ` · ${formatBytes(bytes)}` : '';
      setStatus(`${String(response.message || 'Saved to Downloads')}${size}`);
      window.setTimeout(() => {
        statusLocked = false;
        renderState();
      }, 5000);
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : String(error),
        'error'
      );
      window.setTimeout(() => {
        statusLocked = false;
        renderState();
      }, 7000);
    } finally {
      busy = false;
      renderState();
      void refreshState();
    }
  };

  visiblePhoto.addEventListener('click', () => {
    void runAction(
      'capture-visible-photo',
      { options: imageOptions() },
      'Capturing the visible part…'
    );
  });
  fullPhoto.addEventListener('click', () => {
    void runAction(
      'capture-full-photo',
      { options: imageOptions() },
      'Capturing the full page. Keep this tab visible…'
    );
  });
  visibleVideo.addEventListener('click', () => {
    void runAction(
      'start-video',
      { mode: 'visible', options: videoOptions() },
      'Starting tab recording…'
    );
  });
  fullVideo.addEventListener('click', () => {
    void runAction(
      'start-video',
      { mode: 'full', options: videoOptions() },
      'Starting full-page recording…'
    );
  });
  stopVideo.addEventListener('click', () => {
    void runAction('stop-video', {}, 'Stopping recording…');
  });
  formatSelect.addEventListener('change', () => {
    qualityRow.hidden = formatSelect.value !== 'jpeg';
  });
  speedInput.addEventListener('input', () => {
    speedValue.textContent = `${speedInput.value} px/s`;
  });

  const setExpanded = (expanded: boolean): void => {
    widget.classList.toggle('expanded', expanded);
    panel.hidden = !expanded;
    launcher.setAttribute('aria-expanded', String(expanded));
  };
  launcher.addEventListener('click', () => {
    setExpanded(panel.hidden !== false);
  });
  host.addEventListener('mouseenter', () => setExpanded(true));
  host.addEventListener('mouseleave', () => setExpanded(false));

  (document.body ?? document.documentElement).appendChild(host);
  void refreshState();
  pollTimer = window.setInterval(() => {
    if (disposed || generation !== mountGeneration) {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      return;
    }
    void refreshState();
  }, 1000);

  return {
    unmount: () => {
      disposed = true;
      if (pollTimer !== null) window.clearInterval(pollTimer);
      host.remove();
    },
    isMounted: () => host.isConnected,
  };
};

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountSnapWidget, OPEN_SNAP_WIDGET_ID } from '../widget';

interface SentMessage {
  target?: string;
  type?: string;
  [key: string]: unknown;
}

function mockRuntime(responder?: (message: SentMessage) => unknown) {
  const sent: SentMessage[] = [];
  const runtime = {
    sendMessage: vi.fn(
      (message: SentMessage, callback: (r?: unknown) => void) => {
        sent.push(message);
        try {
          const result = responder?.(message) ?? {};
          callback({ ok: true, ...(result as Record<string, unknown>) });
        } catch (error) {
          callback({
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    ),
    lastError: undefined as { message?: string } | undefined,
  };
  (globalThis as Record<string, unknown>).chrome = { runtime };
  return { runtime, sent };
}

function shadow() {
  const host = document.getElementById(OPEN_SNAP_WIDGET_ID);
  if (!host) throw new Error('widget not mounted');
  return host.shadowRoot as ShadowRoot;
}

function clickButton(label: string) {
  const buttons = Array.from(shadow().querySelectorAll('button'));
  const match = buttons.find(
    (b) => b.title === label || b.textContent?.includes(label)
  );
  if (!match) throw new Error(`button not found: ${label}`);
  match.click();
  return match;
}

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await Promise.resolve();
  await Promise.resolve();
}

describe('mountSnapWidget', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockRuntime();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.getElementById(OPEN_SNAP_WIDGET_ID)?.remove();
    delete (globalThis as Record<string, unknown>).chrome;
    vi.restoreAllMocks();
  });

  it('mounts a shadow-DOM host at fixed position', () => {
    const controller = mountSnapWidget();
    const host = document.getElementById(OPEN_SNAP_WIDGET_ID);
    expect(host).toBeTruthy();
    expect(host?.shadowRoot).toBeTruthy();
    expect(host?.style.position).toBe('fixed');
    expect(controller.isMounted()).toBe(true);
    controller.unmount();
    expect(controller.isMounted()).toBe(false);
  });

  it('replaces any existing widget on remount', () => {
    const first = mountSnapWidget();
    first.unmount();
    mountSnapWidget();
    const hosts = document.querySelectorAll(`#${OPEN_SNAP_WIDGET_ID}`);
    expect(hosts).toHaveLength(1);
  });

  it('expands on launcher click and collapses again', () => {
    mountSnapWidget();
    const panel = shadow().querySelector('.panel') as HTMLElement;
    expect(panel.hidden).toBe(true);
    const launcher = shadow().querySelector('.launcher') as HTMLButtonElement;
    launcher.click();
    expect(panel.hidden).toBe(false);
    expect(launcher.getAttribute('aria-expanded')).toBe('true');
    launcher.click();
    expect(panel.hidden).toBe(true);
  });

  it('expands on mouseenter and collapses on mouseleave', () => {
    mountSnapWidget();
    const host = document.getElementById(OPEN_SNAP_WIDGET_ID) as HTMLElement;
    const panel = shadow().querySelector('.panel') as HTMLElement;
    host.dispatchEvent(new MouseEvent('mouseenter'));
    expect(panel.hidden).toBe(false);
    host.dispatchEvent(new MouseEvent('mouseleave'));
    expect(panel.hidden).toBe(true);
  });

  it('queries capture state on mount', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    expect(sent.some((m) => m.type === 'get-state')).toBe(true);
    vi.useFakeTimers();
  });

  it('sends capture-visible-photo with default png options', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Capture visible part');
    await flush();
    const capture = sent.find((m) => m.type === 'capture-visible-photo');
    expect(capture).toBeTruthy();
    expect((capture?.options as Record<string, unknown>).format).toBe('png');
    vi.useFakeTimers();
  });

  it('sends capture-full-photo when full page clicked', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Capture full page');
    await flush();
    expect(sent.some((m) => m.type === 'capture-full-photo')).toBe(true);
    vi.useFakeTimers();
  });

  it('sends start-video with visible mode', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Record visible tab');
    await flush();
    const start = sent.find((m) => m.type === 'start-video');
    expect(start?.mode).toBe('visible');
    vi.useFakeTimers();
  });

  it('sends start-video with full mode and scan options', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Record full-page scan');
    await flush();
    const start = sent.find((m) => m.type === 'start-video');
    expect(start?.mode).toBe('full');
    expect((start?.options as Record<string, unknown>).scanSpeed).toBe(650);
    vi.useFakeTimers();
  });

  it('sends stop-video when recording and stop clicked', async () => {
    const { sent } = mockRuntime((message) =>
      message.type === 'get-state'
        ? {
            recordingJob: { mode: 'visible', startedAt: Date.now() - 2000 },
            captureJob: null,
          }
        : {}
    );
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Stop recording');
    await flush();
    expect(sent.some((m) => m.type === 'stop-video')).toBe(true);
    vi.useFakeTimers();
  });

  it('shows recording status while recordingJob active', async () => {
    mockRuntime((message) =>
      message.type === 'get-state'
        ? {
            recordingJob: { mode: 'full', startedAt: Date.now() - 65_000 },
            captureJob: null,
          }
        : {}
    );
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    const status = shadow().querySelector('.status') as HTMLElement;
    expect(status.textContent).toContain('Recording');
    const dot = shadow().querySelector('.status-dot') as HTMLElement;
    expect(dot.className).toContain('recording');
    vi.useFakeTimers();
  });

  it('shows capturing status while captureJob active', async () => {
    mockRuntime((message) =>
      message.type === 'get-state'
        ? { recordingJob: null, captureJob: { done: 2, total: 5 } }
        : {}
    );
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    const status = shadow().querySelector('.status') as HTMLElement;
    expect(status.textContent).toContain('Capturing');
    const progress = shadow().querySelector('progress') as HTMLProgressElement;
    expect(progress.max).toBe(5);
    const wrap = shadow().querySelector('.progress-wrap') as HTMLElement;
    expect(wrap.hidden).toBe(false);
    vi.useFakeTimers();
  });

  it('shows saved confirmation with byte size after capture', async () => {
    mockRuntime((message) => {
      if (message.type === 'get-state')
        return { recordingJob: null, captureJob: null };
      return { message: 'Screenshot saved', bytes: 2048 };
    });
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Capture visible part');
    await flush();
    const status = shadow().querySelector('.status') as HTMLElement;
    expect(status.textContent).toContain('Screenshot saved');
    expect(status.textContent).toContain('KB');
    vi.useFakeTimers();
  });

  it('shows error status when capture fails', async () => {
    mockRuntime((message) => {
      if (message.type === 'capture-visible-photo')
        throw new Error('tab is gone');
      return { recordingJob: null, captureJob: null };
    });
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    clickButton('Capture visible part');
    await flush();
    const status = shadow().querySelector('.status') as HTMLElement;
    expect(status.textContent).toContain('tab is gone');
    const dot = shadow().querySelector('.status-dot') as HTMLElement;
    expect(dot.className).toContain('error');
    vi.useFakeTimers();
  });

  it('toggles jpeg quality row with format select', () => {
    mountSnapWidget();
    const rows = Array.from(
      shadow().querySelectorAll('.control-row')
    ) as HTMLElement[];
    const qualityRow = rows.find((r) =>
      r.textContent?.includes('JPEG quality')
    ) as HTMLElement;
    expect(qualityRow.hidden).toBe(true);
    const select = shadow().querySelector('select') as HTMLSelectElement;
    select.value = 'jpeg';
    select.dispatchEvent(new Event('change'));
    expect(qualityRow.hidden).toBe(false);
  });

  it('passes jpeg format and clamped quality when selected', async () => {
    const { sent } = mockRuntime();
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    const select = shadow().querySelector('select') as HTMLSelectElement;
    select.value = 'jpeg';
    select.dispatchEvent(new Event('change'));
    const quality = shadow().querySelector(
      'input[type="range"]'
    ) as HTMLInputElement;
    quality.value = '0.75';
    clickButton('Capture visible part');
    await flush();
    const capture = sent.find((m) => m.type === 'capture-visible-photo');
    const options = capture?.options as Record<string, unknown>;
    expect(options.format).toBe('jpeg');
    expect(options.quality).toBe(0.75);
    vi.useFakeTimers();
  });

  it('updates scan speed readout on input', () => {
    mountSnapWidget();
    const ranges = Array.from(
      shadow().querySelectorAll('input[type="range"]')
    ) as HTMLInputElement[];
    const speed = ranges.find((r) => r.min === '200') as HTMLInputElement;
    speed.value = '900';
    speed.dispatchEvent(new Event('input'));
    const output = shadow().querySelector('output') as HTMLOutputElement;
    expect(output.textContent).toBe('900 px/s');
  });

  it('survives get-state messaging failure silently', async () => {
    mockRuntime(() => {
      throw new Error('worker gone');
    });
    vi.useRealTimers();
    mountSnapWidget();
    await flush();
    const host = document.getElementById(OPEN_SNAP_WIDGET_ID);
    expect(host).toBeTruthy();
    vi.useFakeTimers();
  });

  it('unmount stops polling and removes the host', () => {
    vi.useRealTimers();
    const controller = mountSnapWidget();
    controller.unmount();
    expect(document.getElementById(OPEN_SNAP_WIDGET_ID)).toBeNull();
    vi.useFakeTimers();
  });
});

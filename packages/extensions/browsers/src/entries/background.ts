import { CaptureOrchestrator } from '../background/capture-orchestrator';
import { JobTracker } from '../background/jobs';
import { VideoOrchestrator } from '../background/video-orchestrator';
import {
  installRuntimeMessageHandler,
  sendRuntimeMessage,
  sendTabMessage,
} from '../shared/messaging';
import type {
  CaptureJob,
  ImageOptions,
  RecordingJob,
  VideoMode,
  VideoOptions,
} from '../shared/types';

const OFFSCREEN_URL = 'offscreen.html';

const jobs = new JobTracker();
const sleep = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function getActiveTab(): Promise<
  chrome.tabs.Tab & { id: number; windowId: number }
> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab?.id || typeof tab.windowId !== 'number') {
    throw new Error('No active browser tab is available.');
  }
  return tab as chrome.tabs.Tab & { id: number; windowId: number };
}

async function assertTabStillActive(tabId: number) {
  const tab = await chrome.tabs.get(tabId);
  if (!tab) throw new Error('The captured tab no longer exists.');
  if (!tab.active)
    throw new Error('Capture stopped because the tab is no longer active.');
  return tab as chrome.tabs.Tab & { id: number; windowId: number };
}

async function ensureOffscreenDocument(): Promise<void> {
  const contexts = await chrome.runtime.getContexts({});
  const existing = contexts.find(
    (context) =>
      context.contextType === 'OFFSCREEN_DOCUMENT' &&
      (context.documentUrl || '').includes(OFFSCREEN_URL)
  );
  if (existing) return;

  await chrome.offscreen.createDocument({
    url: OFFSCREEN_URL,
    reasons: ['USER_MEDIA', 'BLOBS'] as chrome.offscreen.Reason[],
    justification:
      'Stitch full-page screenshots on a canvas and record captured tabs with MediaRecorder.',
  });
}

async function sendOffscreen(
  message: Record<string, unknown>,
  attempts = 12
): Promise<Record<string, unknown>> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      return await sendRuntimeMessage({ target: 'offscreen', ...message });
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      if (
        !/receiving end|establish connection|message port closed/i.test(
          lastError.message
        )
      )
        break;
      await sleep(80);
    }
  }
  throw lastError || new Error('The offscreen worker is unavailable.');
}

async function injectContentScript(tabId: number): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js'],
    });
  } catch {
    throw new Error(
      'Open Snap cannot access this page. Browser-internal pages, the Chrome Web Store, and some restricted pages cannot be captured.'
    );
  }
}

async function sendContent(
  tabId: number,
  message: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    return await sendTabMessage(tabId, message);
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    if (!/receiving end|establish connection|message port closed/i.test(text))
      throw error;
    await injectContentScript(tabId);
    return sendTabMessage(tabId, message);
  }
}

async function downloadObjectUrl(
  objectUrl: string,
  filename: string
): Promise<number> {
  return chrome.downloads.download({
    url: objectUrl,
    filename,
    conflictAction: 'uniquify',
    saveAs: false,
  });
}

async function captureVisibleTab(
  windowId: number,
  imageDetails: { format: 'png' | 'jpeg'; quality?: number }
): Promise<string> {
  return chrome.tabs.captureVisibleTab(windowId, imageDetails);
}

async function persistRecordingJob(job: RecordingJob | null): Promise<void> {
  try {
    const session = chrome.storage.session;
    if (job) await session.set({ recordingJob: job });
    else await session.remove('recordingJob');
  } catch {
    return;
  }
}

async function updateRecordingBadge(recording: boolean): Promise<void> {
  if (recording) {
    await chrome.action.setBadgeBackgroundColor({ color: '#d92d20' });
    await chrome.action.setBadgeText({ text: 'REC' });
  } else {
    await chrome.action.setBadgeText({ text: '' });
  }
}

function randomId(): string {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

const captureOrchestrator = new CaptureOrchestrator(
  {
    getActiveTab,
    assertTabStillActive,
    captureVisibleTab,
    downloadObjectUrl,
    ensureOffscreen: ensureOffscreenDocument,
    sendOffscreen,
    injectContent: injectContentScript,
    sendContent,
  },
  jobs
);

const videoOrchestrator = new VideoOrchestrator(
  {
    getActiveTab,
    assertTabStillActive,
    ensureOffscreen: ensureOffscreenDocument,
    getMediaStreamId: async (tabId) =>
      chrome.tabCapture.getMediaStreamId({ targetTabId: tabId }),
    sendOffscreen,
    injectContent: injectContentScript,
    sendContent,
    downloadObjectUrl,
    persistRecordingJob,
    updateRecordingBadge,
    randomId,
    now: () => Date.now(),
    sleep,
  },
  jobs
);

async function recoverRecordingState(): Promise<void> {
  try {
    const stored = await chrome.storage.session.get('recordingJob');
    const storedJob = stored.recordingJob as RecordingJob | undefined;
    if (!storedJob) return;

    const contexts = await chrome.runtime.getContexts({});
    const offscreenDocument = contexts.find(
      (context) =>
        context.contextType === 'OFFSCREEN_DOCUMENT' &&
        (context.documentUrl || '').includes(OFFSCREEN_URL)
    );
    if ((offscreenDocument?.documentUrl || '').endsWith('#recording')) {
      jobs.restoreRecording(storedJob);
      await updateRecordingBadge(true);
    } else {
      await chrome.storage.session.remove('recordingJob');
    }
  } catch {
    return;
  }
}

const stateReady = recoverRecordingState();

async function getState(): Promise<{
  captureJob: CaptureJob | null;
  recordingJob: RecordingJob | null;
}> {
  await stateReady;
  return {
    captureJob: jobs.capture,
    recordingJob: jobs.recording,
  };
}

async function handleBackgroundMessage(
  message: Record<string, unknown>
): Promise<Record<string, unknown>> {
  await stateReady;
  switch (message.type) {
    case 'capture-visible-photo':
      return captureVisiblePhotoResult(
        await captureOrchestrator.captureVisiblePhoto(
          (message.options || {}) as ImageOptions
        )
      );
    case 'capture-full-photo':
      return captureVisiblePhotoResult(
        await captureOrchestrator.captureFullPhoto(
          (message.options || {}) as ImageOptions
        )
      );
    case 'start-video':
      return captureVisiblePhotoResult(
        await videoOrchestrator.startVideo(
          (message.mode || 'visible') as VideoMode,
          (message.options || {}) as VideoOptions
        )
      );
    case 'stop-video':
      return captureVisiblePhotoResult(
        await videoOrchestrator.stopVideoRecording()
      );
    case 'recording-ended':
      return captureVisiblePhotoResult(
        await videoOrchestrator.finishExternallyEndedRecording(
          message as { error?: string; result?: never }
        )
      );
    case 'get-state':
      return getState();
    default:
      throw new Error(`Unknown background command: ${String(message.type)}`);
  }
}

function captureVisiblePhotoResult<T extends object>(
  result: T
): T & Record<string, unknown> {
  return result as T & Record<string, unknown>;
}

chrome.action.onClicked.addListener((tab) => {
  void (async () => {
    if (!tab.id) return;
    try {
      await injectContentScript(tab.id);
      await chrome.tabs.sendMessage(tab.id, {
        target: 'content',
        type: 'mount-widget',
      });
    } catch {
      await chrome.action.setBadgeText({ text: '!' });
      await chrome.action.setBadgeBackgroundColor({ color: '#d92d20' });
      setTimeout(() => {
        void chrome.action.setBadgeText({ text: '' });
      }, 3000);
    }
  })();
});

installRuntimeMessageHandler('background', handleBackgroundMessage);

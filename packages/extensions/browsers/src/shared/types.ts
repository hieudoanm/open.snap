export type ImageFormat = 'png' | 'jpeg';
export type VideoMode = 'visible' | 'full';

export interface ImageOptions {
  format?: ImageFormat;
  quality?: number;
  warm?: boolean;
}

export interface VideoOptions {
  scanSpeed?: number;
  videoBitsPerSecond?: number;
}

export interface PageMetrics {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  maxX: number;
  maxY: number;
  devicePixelRatio: number;
}

export interface CaptureJob {
  kind: 'full-photo';
  tabId: number;
  startedAt: number;
  done: number;
  total: number;
}

export interface RecordingJob {
  id: string;
  mode: VideoMode;
  tabId: number;
  title: string;
  startedAt: number;
  scanSpeed: number;
  mimeType?: string;
  filename: string;
}

export interface BrowserTabLike {
  id: number;
  windowId: number;
  title?: string;
  active?: boolean;
}

export interface ExtensionResponse {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
}

export interface DownloadedFile {
  downloadId?: number;
  bytes?: number;
  message: string;
}

export interface StitchResult {
  objectUrl?: string;
  downloadId?: number;
  bytes: number;
  width: number;
  height: number;
  frames: number;
  downscaled: boolean;
  mimeType: string;
}

export interface RecordingResult {
  objectUrl?: string;
  filename?: string;
  downloadId?: number;
  bytes: number;
  mimeType: string;
  message?: string;
}

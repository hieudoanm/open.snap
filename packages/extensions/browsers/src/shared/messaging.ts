import type { ExtensionResponse } from "./types";

type RuntimeMessage = Record<string, unknown>;
type SendResponse = (response: ExtensionResponse) => void;

interface RuntimeLike {
  sendMessage: unknown;
}

interface TabsLike {
  sendMessage: unknown;
}

interface LastErrorLike {
  lastError?: { message?: string };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function responseFailure(response?: ExtensionResponse): Error {
  return new Error(
    response?.error || "The extension worker did not complete the operation.",
  );
}

export function sendRuntimeMessage(
  message: RuntimeMessage,
  runtime: RuntimeLike = chrome.runtime as unknown as RuntimeLike,
  chromeLike: LastErrorLike = {
    get lastError() {
      return chrome.runtime.lastError;
    },
  },
): Promise<ExtensionResponse> {
  return new Promise((resolve, reject) => {
    (
      runtime.sendMessage as (
        value: RuntimeMessage,
        callback: (response?: ExtensionResponse) => void,
      ) => void
    )(message, (response) => {
      const runtimeError = chromeLike.lastError;
      if (runtimeError) {
        reject(
          new Error(runtimeError.message || "Extension messaging failed."),
        );
        return;
      }
      if (!response?.ok) {
        reject(responseFailure(response));
        return;
      }
      resolve(response);
    });
  });
}

export function sendTabMessage(
  tabId: number,
  message: RuntimeMessage,
  tabs: TabsLike = chrome.tabs as unknown as TabsLike,
  chromeLike: LastErrorLike = {
    get lastError() {
      return chrome.runtime.lastError;
    },
  },
): Promise<ExtensionResponse> {
  return new Promise((resolve, reject) => {
    (
      tabs.sendMessage as (
        id: number,
        value: RuntimeMessage,
        callback: (response?: ExtensionResponse) => void,
      ) => void
    )(tabId, { target: "content", ...message }, (response) => {
      const runtimeError = chromeLike.lastError;
      if (runtimeError) {
        reject(
          new Error(runtimeError.message || "Content-script messaging failed."),
        );
        return;
      }
      if (!response?.ok) {
        reject(responseFailure(response));
        return;
      }
      resolve(response);
    });
  });
}

export function installRuntimeMessageHandler(
  target: string,
  handler: (message: RuntimeMessage) => Promise<Record<string, unknown>>,
): void {
  chrome.runtime.onMessage.addListener(
    (message: RuntimeMessage, _sender, sendResponse: SendResponse) => {
      if (message?.target !== target) return false;
      handler(message)
        .then((result) => sendResponse({ ok: true, ...result }))
        .catch((error) =>
          sendResponse({ ok: false, error: errorMessage(error) }),
        );
      return true;
    },
  );
}

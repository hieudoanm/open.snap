import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  installRuntimeMessageHandler,
  sendRuntimeMessage,
  sendTabMessage,
} from '../messaging';
import type { ExtensionResponse } from '../types';

interface FakeRuntime {
  sendMessage: ReturnType<typeof vi.fn>;
}

function runtimeReturning(
  response: ExtensionResponse | undefined,
  lastError?: { message?: string }
) {
  const chromeLike = { lastError };
  const runtime: FakeRuntime = {
    sendMessage: vi.fn(
      (_message: unknown, callback: (r?: ExtensionResponse) => void) => {
        callback(response);
      }
    ),
  };
  return { runtime, chromeLike };
}

describe('sendRuntimeMessage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('resolves with an ok response', async () => {
    const { runtime, chromeLike } = runtimeReturning({ ok: true, value: 42 });
    await expect(
      sendRuntimeMessage({ type: 'x' }, runtime, chromeLike)
    ).resolves.toEqual({
      ok: true,
      value: 42,
    });
  });

  it('rejects when chrome.lastError is set', async () => {
    const { runtime, chromeLike } = runtimeReturning(undefined, {
      message: 'worker gone',
    });
    await expect(sendRuntimeMessage({}, runtime, chromeLike)).rejects.toThrow(
      'worker gone'
    );
  });

  it('rejects with lastError fallback message', async () => {
    const { runtime, chromeLike } = runtimeReturning(undefined, {});
    await expect(sendRuntimeMessage({}, runtime, chromeLike)).rejects.toThrow(
      'Extension messaging failed.'
    );
  });

  it('rejects when response is missing or not ok', async () => {
    const { runtime, chromeLike } = runtimeReturning(undefined);
    await expect(sendRuntimeMessage({}, runtime, chromeLike)).rejects.toThrow(
      'The extension worker did not complete the operation.'
    );

    const failing = runtimeReturning({ ok: false, error: 'nope' });
    await expect(
      sendRuntimeMessage({}, failing.runtime, failing.chromeLike)
    ).rejects.toThrow('nope');
  });
});

describe('sendTabMessage', () => {
  it('adds the content target and resolves', async () => {
    const tabs = {
      sendMessage: vi.fn(
        (
          _tabId: number,
          _message: unknown,
          callback: (r?: ExtensionResponse) => void
        ) => {
          callback({ ok: true });
        }
      ),
    };
    const result = await sendTabMessage(7, { type: 'ping' }, tabs, {});
    expect(result.ok).toBe(true);
    expect(tabs.sendMessage.mock.calls[0][1]).toMatchObject({
      target: 'content',
      type: 'ping',
    });
  });

  it('rejects on lastError and on failed responses', async () => {
    const tabsErr = {
      sendMessage: vi.fn(
        (_t: number, _m: unknown, cb: (r?: ExtensionResponse) => void) =>
          cb(undefined)
      ),
    };
    await expect(
      sendTabMessage(1, {}, tabsErr, { lastError: { message: 'tab dead' } })
    ).rejects.toThrow('tab dead');

    const tabsFail = {
      sendMessage: vi.fn(
        (_t: number, _m: unknown, cb: (r?: ExtensionResponse) => void) =>
          cb({ ok: false })
      ),
    };
    await expect(sendTabMessage(1, {}, tabsFail, {})).rejects.toThrow(
      'The extension worker did not complete the operation.'
    );

    const tabsFallback = {
      sendMessage: vi.fn(
        (_t: number, _m: unknown, cb: (r?: ExtensionResponse) => void) =>
          cb({ ok: false, error: 'script missing' })
      ),
    };
    await expect(sendTabMessage(1, {}, tabsFallback, {})).rejects.toThrow(
      'script missing'
    );
  });
});

describe('installRuntimeMessageHandler', () => {
  function captureListener() {
    const listeners: Array<(...args: unknown[]) => unknown> = [];
    const chromeMock = {
      runtime: {
        onMessage: {
          addListener: (listener: (...args: unknown[]) => unknown) =>
            listeners.push(listener),
        },
      },
    };
    vi.stubGlobal('chrome', chromeMock);
    return listeners;
  }

  it('ignores messages for other targets', () => {
    const listeners = captureListener();
    installRuntimeMessageHandler('mine', async () => ({ done: true }));
    const sendResponse = vi.fn();
    expect(listeners[0]({ target: 'other' }, {}, sendResponse)).toBe(false);
    expect(sendResponse).not.toHaveBeenCalled();
  });

  it('responds ok with handler results', async () => {
    const listeners = captureListener();
    installRuntimeMessageHandler('mine', async () => ({ value: 7 }));
    const sendResponse = vi.fn();
    expect(listeners[0]({ target: 'mine' }, {}, sendResponse)).toBe(true);
    await vi.waitFor(() =>
      expect(sendResponse).toHaveBeenCalledWith({ ok: true, value: 7 })
    );
  });

  it('responds with an error when the handler rejects', async () => {
    const listeners = captureListener();
    installRuntimeMessageHandler('mine', async () => {
      throw new Error('handler broke');
    });
    const sendResponse = vi.fn();
    listeners[0]({ target: 'mine' }, {}, sendResponse);
    await vi.waitFor(() =>
      expect(sendResponse).toHaveBeenCalledWith({
        ok: false,
        error: 'handler broke',
      })
    );
  });

  it('stringifies non-Error rejections', async () => {
    const listeners = captureListener();
    installRuntimeMessageHandler('mine', async () => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw 'string failure';
    });
    const sendResponse = vi.fn();
    listeners[0]({ target: 'mine' }, {}, sendResponse);
    await vi.waitFor(() =>
      expect(sendResponse).toHaveBeenCalledWith({
        ok: false,
        error: 'string failure',
      })
    );
  });
});

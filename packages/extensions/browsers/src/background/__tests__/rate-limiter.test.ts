import { describe, expect, it, vi } from 'vitest';
import { CaptureRateLimiter } from '../rate-limiter';

describe('CaptureRateLimiter', () => {
  it('waits for the remaining interval', async () => {
    let now = 1000;
    const sleeps: number[] = [];
    const limiter = new CaptureRateLimiter(
      500,
      () => now,
      async (ms) => {
        sleeps.push(ms);
        now += ms;
      }
    );
    limiter.mark();
    now += 200;
    await limiter.wait();
    expect(sleeps).toEqual([300]);
  });

  it('does not sleep when the interval already elapsed', async () => {
    let now = 0;
    const sleep = vi.fn(async () => undefined);
    const limiter = new CaptureRateLimiter(500, () => now, sleep);
    limiter.mark();
    now += 600;
    await limiter.wait();
    expect(sleep).not.toHaveBeenCalled();
  });

  it('does not sleep before the first capture', async () => {
    const sleep = vi.fn(async () => undefined);
    const limiter = new CaptureRateLimiter(500, () => 10_000, sleep);
    await limiter.wait();
    expect(sleep).not.toHaveBeenCalled();
  });

  it('uses real timers by default', async () => {
    const limiter = new CaptureRateLimiter(1);
    limiter.mark();
    await limiter.wait();
    await expect(limiter.wait()).resolves.toBeUndefined();
  });
});

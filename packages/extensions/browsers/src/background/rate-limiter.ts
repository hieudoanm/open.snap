export class CaptureRateLimiter {
  private lastCaptureAt = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly intervalMs = 520,
    private readonly now: () => number = () => Date.now(),
    private readonly sleep: (milliseconds: number) => Promise<void> = (
      milliseconds,
    ) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
  ) {}

  async wait(): Promise<void> {
    const wait = this.intervalMs - (this.now() - this.lastCaptureAt);
    if (wait > 0) await this.sleep(wait);
  }

  mark(): void {
    this.lastCaptureAt = this.now();
  }
}

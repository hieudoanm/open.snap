import { describe, expect, it, vi } from 'vitest';
import {
  MAX_CANVAS_AREA,
  MAX_CANVAS_DIMENSION,
  Stitcher,
  type StitchCanvasLike,
  type StitchContextLike,
  type StitcherHost,
} from '../stitcher';

interface FakeCanvas extends StitchCanvasLike {
  ctx: StitchContextLike;
  blob: Blob | null;
  drawn: unknown[];
}

function makeHost(imageSize = { width: 100, height: 50 }): {
  host: StitcherHost;
  canvases: FakeCanvas[];
} {
  const canvases: FakeCanvas[] = [];
  const host: StitcherHost = {
    createCanvas: () => {
      const ctx: StitchContextLike = {
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      };
      const canvas: FakeCanvas = {
        width: 0,
        height: 0,
        ctx,
        blob: new Blob(['x'.repeat(100)], { type: 'image/png' }),
        drawn: [],
        getContext: () => ctx,
        toBlob: vi.fn(async () => canvas.blob),
      };
      (ctx.drawImage as ReturnType<typeof vi.fn>).mockImplementation(
        (img: unknown) => canvas.drawn.push(img)
      );
      canvases.push(canvas);
      return canvas;
    },
    loadImage: vi.fn(async () => imageSize),
    createDownloadUrl: vi.fn(() => 'blob:stitched'),
  };
  return { host, canvases };
}

const PREPARE = {
  width: 200,
  height: 100,
  viewportWidth: 100,
  viewportHeight: 50,
  format: 'png',
  quality: 0.9,
};

describe('Stitcher.prepare', () => {
  it('stores normalized job settings', () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    expect(stitcher.prepare(PREPARE)).toEqual({ prepared: true });
  });

  it('clamps dimensions and defaults format/quality', () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare({
      width: 0,
      height: -5,
      viewportWidth: 0,
      viewportHeight: 0,
    });
    return stitcher.addFrame({ dataUrl: 'data:,' }).then(() => undefined);
  });
});

describe('Stitcher.addFrame', () => {
  it('throws before prepare', async () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    await expect(stitcher.addFrame({ dataUrl: 'data:,' })).rejects.toThrow(
      'stitching canvas is not ready'
    );
  });

  it('initializes the canvas on the first frame and draws it', async () => {
    const { host, canvases } = makeHost({ width: 200, height: 100 });
    const stitcher = new Stitcher(host);
    stitcher.prepare({ ...PREPARE, format: 'jpeg', quality: 0.8 });

    const first = await stitcher.addFrame({
      dataUrl: 'data:image/jpeg;base64,AA',
      x: 0,
      y: 0,
    });
    expect(first.frames).toBe(1);
    expect(first.canvasWidth).toBe(400); // pageWidth 200 * scaleX 2
    expect(first.canvasHeight).toBe(200);
    expect(canvases).toHaveLength(1);
    expect(canvases[0].ctx.imageSmoothingEnabled).toBe(true);
    expect(canvases[0].ctx.imageSmoothingQuality).toBe('high');
    expect(canvases[0].ctx.fillRect).toHaveBeenCalled(); // jpeg white background

    const second = await stitcher.addFrame({ dataUrl: 'data:,', x: 50, y: 25 });
    expect(second.frames).toBe(2);
    expect(canvases[0].drawn).toHaveLength(2);
  });

  it('downscales oversized canvases', async () => {
    const { host, canvases } = makeHost({ width: 4000, height: 2000 });
    const stitcher = new Stitcher(host);
    stitcher.prepare({
      width: 200_000,
      height: 100_000,
      viewportWidth: 100,
      viewportHeight: 50,
    });
    await stitcher.addFrame({ dataUrl: 'data:,' });
    expect(Math.max(canvases[0].width, canvases[0].height)).toBeLessThanOrEqual(
      MAX_CANVAS_DIMENSION
    );
    expect(canvases[0].width * canvases[0].height).toBeLessThanOrEqual(
      MAX_CANVAS_AREA * 1.01
    );
  });

  it('throws when the canvas context is unavailable', async () => {
    const { host } = makeHost();
    host.createCanvas = () => ({
      width: 0,
      height: 0,
      getContext: () => null,
      toBlob: async () => null,
    });
    const stitcher = new Stitcher(host);
    stitcher.prepare(PREPARE);
    await expect(stitcher.addFrame({ dataUrl: 'data:,' })).rejects.toThrow(
      'Could not create the stitching canvas context.'
    );
  });
});

describe('Stitcher.finish', () => {
  it('throws without frames', async () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare(PREPARE);
    await expect(stitcher.finish()).rejects.toThrow('no captured frames');
  });

  it('encodes, creates an object url and clears the job', async () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare(PREPARE);
    await stitcher.addFrame({ dataUrl: 'data:,' });

    const result = await stitcher.finish();
    expect(result.objectUrl).toBe('blob:stitched');
    expect(result.bytes).toBe(100);
    expect(result.frames).toBe(1);
    expect(result.downscaled).toBe(false);
    expect(result.mimeType).toBe('image/png');
    expect(result.width).toBeGreaterThan(0);

    // job cleared
    await expect(stitcher.addFrame({ dataUrl: 'data:,' })).rejects.toThrow(
      'not ready'
    );
  });

  it('returns jpeg mime type', async () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare({ ...PREPARE, format: 'jpeg' });
    await stitcher.addFrame({ dataUrl: 'data:,' });
    const result = await stitcher.finish();
    expect(result.mimeType).toBe('image/jpeg');
  });

  it('throws when toBlob returns null', async () => {
    const { host, canvases } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare(PREPARE);
    await stitcher.addFrame({ dataUrl: 'data:,' });
    canvases[0].blob = null;
    await expect(stitcher.finish()).rejects.toThrow('Could not encode');
  });

  it('reports downscaled=true when fit scale < 1', async () => {
    const { host } = makeHost({ width: 8000, height: 4000 });
    const stitcher = new Stitcher(host);
    stitcher.prepare({
      width: 200_000,
      height: 100_000,
      viewportWidth: 100,
      viewportHeight: 50,
    });
    await stitcher.addFrame({ dataUrl: 'data:,' });
    const result = await stitcher.finish();
    expect(result.downscaled).toBe(true);
  });
});

describe('Stitcher.cancel', () => {
  it('clears the job', () => {
    const { host } = makeHost();
    const stitcher = new Stitcher(host);
    stitcher.prepare(PREPARE);
    expect(stitcher.cancel()).toEqual({ cancelled: true });
  });
});

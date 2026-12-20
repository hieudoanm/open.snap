export const MAX_CANVAS_DIMENSION = 16_000;
export const MAX_CANVAS_AREA = 120_000_000;

export interface StitchImageLike {
  width: number;
  height: number;
}

export interface StitchContextLike {
  imageSmoothingEnabled: boolean;
  imageSmoothingQuality: ImageSmoothingQuality;
  fillStyle: string | CanvasGradient | CanvasPattern;
  fillRect(x: number, y: number, width: number, height: number): void;
  drawImage(
    image: unknown,
    x: number,
    y: number,
    width: number,
    height: number,
  ): void;
}

export interface StitchCanvasLike {
  width: number;
  height: number;
  getContext(): StitchContextLike | null;
  toBlob(type: string, quality: number): Promise<Blob | null>;
}

export interface StitcherHost {
  createCanvas(): StitchCanvasLike;
  loadImage(dataUrl: string): Promise<StitchImageLike>;
  createDownloadUrl(blob: Blob): string;
}

interface StitchJob {
  pageWidth: number;
  pageHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  format: "png" | "jpeg";
  quality: number;
  frames: number;
  canvas: StitchCanvasLike | null;
  context: StitchContextLike | null;
  scaleX: number;
  scaleY: number;
  outputScale: number;
}

export class Stitcher {
  private job: StitchJob | null = null;

  constructor(private readonly host: StitcherHost) {}

  prepare(message: {
    width: number;
    height: number;
    viewportWidth: number;
    viewportHeight: number;
    format?: string;
    quality?: number;
  }): { prepared: true } {
    this.job = {
      pageWidth: Math.max(1, message.width),
      pageHeight: Math.max(1, message.height),
      viewportWidth: Math.max(1, message.viewportWidth),
      viewportHeight: Math.max(1, message.viewportHeight),
      format: message.format === "jpeg" ? "jpeg" : "png",
      quality: Number(message.quality) || 0.92,
      frames: 0,
      canvas: null,
      context: null,
      scaleX: 1,
      scaleY: 1,
      outputScale: 1,
    };
    return { prepared: true };
  }

  async addFrame(message: {
    dataUrl: string;
    x?: number;
    y?: number;
  }): Promise<{ frames: number; canvasWidth: number; canvasHeight: number }> {
    if (!this.job) throw new Error("The stitching canvas is not ready.");
    const image = await this.host.loadImage(message.dataUrl);
    if (!this.job.canvas) this.initializeCanvas(image);

    const outputScale = this.job.outputScale;
    const x = (message.x || 0) * this.job.scaleX * outputScale;
    const y = (message.y || 0) * this.job.scaleY * outputScale;
    const width = image.width * outputScale;
    const height = image.height * outputScale;
    this.job.context?.drawImage(image, x, y, width, height);
    this.job.frames += 1;

    return {
      frames: this.job.frames,
      canvasWidth: this.job.canvas?.width || 0,
      canvasHeight: this.job.canvas?.height || 0,
    };
  }

  async finish(): Promise<{
    objectUrl: string;
    bytes: number;
    width: number;
    height: number;
    frames: number;
    downscaled: boolean;
    mimeType: string;
  }> {
    if (!this.job?.canvas || !this.job.frames) {
      throw new Error("There are no captured frames to stitch.");
    }

    const job = this.job;
    const canvas = job.canvas;
    if (!canvas) throw new Error("There are no captured frames to stitch.");
    const mimeType = job.format === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await canvas.toBlob(mimeType, job.quality);
    if (!blob) throw new Error("Could not encode the stitched image.");
    const objectUrl = this.host.createDownloadUrl(blob);

    this.job = null;
    return {
      objectUrl,
      bytes: blob.size,
      width: canvas.width,
      height: canvas.height,
      frames: job.frames,
      downscaled: job.outputScale < 1,
      mimeType,
    };
  }

  cancel(): { cancelled: true } {
    this.job = null;
    return { cancelled: true };
  }

  private initializeCanvas(firstImage: StitchImageLike): void {
    if (!this.job) throw new Error("The stitching canvas is not ready.");
    const scaleX = firstImage.width / this.job.viewportWidth;
    const scaleY = firstImage.height / this.job.viewportHeight;
    const rawWidth = Math.max(1, this.job.pageWidth * scaleX);
    const rawHeight = Math.max(1, this.job.pageHeight * scaleY);
    const fitScale = Math.min(
      1,
      MAX_CANVAS_DIMENSION / rawWidth,
      MAX_CANVAS_DIMENSION / rawHeight,
      Math.sqrt(MAX_CANVAS_AREA / (rawWidth * rawHeight)),
    );

    const canvas = this.host.createCanvas();
    canvas.width = Math.max(1, Math.round(rawWidth * fitScale));
    canvas.height = Math.max(1, Math.round(rawHeight * fitScale));
    const context = canvas.getContext();
    if (!context)
      throw new Error("Could not create the stitching canvas context.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    if (this.job.format === "jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    this.job.canvas = canvas;
    this.job.context = context;
    this.job.scaleX = scaleX;
    this.job.scaleY = scaleY;
    this.job.outputScale = fitScale;
  }
}

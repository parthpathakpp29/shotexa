import { assertRasterSize } from "@/core/conversion/raster";
import { readImageSize } from "@/core/image/image-size";
import { encodeCanvas, prepareBackground } from "./encode";
import { FORMAT_MIME, type OutputFormat } from "./formats";
import { decodePhoto } from "./photo-input";
import { optimizePng } from "./png-optimize";
import { withPrintDensity } from "./print-density";
import { MAX_TARGET_ATTEMPTS, searchTargetSize } from "./target-size";

export type ResizeUnit = "px" | "%" | "cm" | "mm" | "in";
export type ResizeMode = "fit" | "fill" | "crop" | "stretch";
export type Size = { width: number; height: number };
export interface ResizeOptions {
  width: number;
  height: number;
  unit: ResizeUnit;
  dpi: number;
  ratio: "source" | number | null;
  mode: ResizeMode;
  format: OutputFormat;
  quality: number;
  minimum: number;
  /** Whole bytes, or null when no maximum was requested. */
  maximum: number | null;
  reduceDimensions: boolean;
  background: string;
  /** Rewrite PNG output losslessly, because the browser's own encoder favours speed over size. */
  optimizePng?: boolean;
}
export interface ResizedImage extends Size {
  blob: Blob;
  original: Size;
  meetsRange: boolean;
  dimensionReduced: boolean;
  /** The source had wider colours than this browser can export, so they were converted to sRGB. */
  convertedToSrgb?: boolean;
}

/** The profile sits before the image data, so the first bytes are enough. */
async function hasColorProfile(blob: Blob) {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  return /ICC_PROFILE\0|iCCP|cICP|ICCP/.test(new TextDecoder("latin1").decode(head));
}

export function resizeBox(source: Size, options: ResizeOptions): Size {
  const { width, height, unit, dpi, ratio } = options;
  const physical = unit === "in" || unit === "cm" || unit === "mm";
  if (!Number.isFinite(width) || width <= 0 || (unit !== "%" && ratio === null && (!Number.isFinite(height) || height <= 0))) {
    throw new Error("Enter positive, valid dimensions.");
  }
  if (physical && (!Number.isFinite(dpi) || dpi < 36 || dpi > 1200)) throw new Error("Choose a DPI between 36 and 1200.");
  const scale = unit === "in" ? dpi : unit === "cm" ? dpi / 2.54 : unit === "mm" ? dpi / 25.4 : 1;
  const resolvedRatio = ratio === "source" ? source.width / source.height : ratio;
  if (resolvedRatio !== null && (!Number.isFinite(resolvedRatio) || resolvedRatio <= 0)) throw new Error("Enter a positive aspect ratio.");
  const size = unit === "%"
    ? { width: source.width * width / 100, height: source.height * width / 100 }
    : { width: width * scale, height: (resolvedRatio ? width / resolvedRatio : height) * scale };
  const box = { width: Math.max(1, Math.round(size.width)), height: Math.max(1, Math.round(size.height)) };
  assertRasterSize(box.width, box.height);
  return box;
}

/** The same physical or pixel size expressed in another unit, for switching units without a jump. */
export function pixelsInUnit(pixels: number, unit: Exclude<ResizeUnit, "%">, dpi: number): number {
  if (unit === "px") return Math.max(1, Math.round(pixels));
  const perInch = unit === "in" ? 1 : unit === "cm" ? 2.54 : 25.4;
  return Math.max(0.01, Math.round((pixels / dpi) * perInch * 100) / 100);
}

/** Exact output dimensions for a source, before any optional reduction to meet a byte limit. */
export function plannedSize(source: Size, options: ResizeOptions): Size {
  return resizePlacement(source, resizeBox(source, options), options.mode).canvas;
}

export function resizePlacement(source: Size, box: Size, mode: ResizeMode) {
  if (mode === "stretch") return { ...box, x: 0, y: 0, canvas: box };
  const widthScale = box.width / source.width;
  const heightScale = box.height / source.height;
  const scale = mode === "crop" ? Math.max(widthScale, heightScale) : Math.min(widthScale, heightScale);
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const canvas = mode === "fit" ? { width, height } : box;
  return { width, height, x: (canvas.width - width) / 2, y: (canvas.height - height) / 2, canvas };
}

/**
 * With `wide`, renders in Display P3 and embeds that profile. If the browser cannot do both, the photo
 * is converted to sRGB instead, because P3 values without a profile would display with wrong colours.
 */
export async function resizeBitmap(
  image: ImageBitmap | HTMLImageElement,
  options: ResizeOptions,
  signal?: AbortSignal,
  progress?: (fraction: number) => void,
  wide = false,
): Promise<ResizedImage> {
  const original = "naturalWidth" in image ? { width: image.naturalWidth, height: image.naturalHeight } : { width: image.width, height: image.height };
  const initial = resizeBox(original, options);
  const { minimum, maximum, format, quality } = options;
  if (!Number.isFinite(quality) || quality < 0.5 || quality > 1) throw new Error("Choose an image quality between 50 and 100%.");
  const validMaximum = maximum === null || (Number.isSafeInteger(maximum) && maximum > 0 && minimum <= maximum);
  if (!Number.isSafeInteger(minimum) || minimum < 0 || !validMaximum) {
    throw new Error("Enter a valid size range. The minimum must be at or below the maximum.");
  }
  const inSrgb = async () => ({ ...await resizeBitmap(image, options, signal, progress), convertedToSrgb: true });
  const canvas = !wide && typeof OffscreenCanvas === "function" ? new OffscreenCanvas(1, 1) : document.createElement("canvas");
  const count = options.reduceDimensions && maximum !== null ? 4 : 1;
  let nearest: ResizedImage | undefined;
  let box = initial;
  const distance = (size: number) => size < minimum ? minimum - size : maximum !== null && size > maximum ? size - maximum : 0;
  try {
    if (wide) {
      const settings = (canvas as HTMLCanvasElement).getContext("2d", { colorSpace: "display-p3" })?.getContextAttributes?.();
      if (settings?.colorSpace !== "display-p3") return await inSrgb();
    }
    for (let round = 0; round < count; round++) {
      signal?.throwIfAborted();
      const placement = resizePlacement(original, box, options.mode);
      canvas.width = placement.canvas.width;
      canvas.height = placement.canvas.height;
      const ctx = canvas.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      if (!ctx) throw new Error("This browser could not allocate a canvas for those dimensions.");
      prepareBackground(ctx, format, canvas.width, canvas.height, options.background);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, placement.x, placement.y, placement.width, placement.height);
      const encode = async (q: number) => {
        signal?.throwIfAborted();
        let blob = await encodeCanvas(canvas, format, q);
        signal?.throwIfAborted();
        if (!blob || blob.type !== FORMAT_MIME[format]) throw new Error("This browser could not export the selected format.");
        if (options.unit === "cm" || options.unit === "mm" || options.unit === "in") blob = await withPrintDensity(blob, options.dpi);
        if (format === "png" && options.optimizePng) {
          const optimized = await optimizePng(blob, { signal });
          signal?.throwIfAborted();
          if (optimized && optimized.size < blob.size) blob = optimized;
        }
        const bytes = blob.size;
        const candidate = { blob, width: canvas.width, height: canvas.height, original, meetsRange: distance(bytes) === 0, dimensionReduced: round > 0 };
        // Retry quality at the same dimensions before moving to a smaller box.
        if (!nearest || distance(bytes) < distance(nearest.blob.size) || candidate.meetsRange) nearest = candidate;
        return bytes;
      };
      let smallest = Infinity;
      if (format !== "png" && (maximum !== null || minimum)) {
        await searchTargetSize(maximum ?? Number.MAX_SAFE_INTEGER, quality, async q => {
          const bytes = await encode(q);
          smallest = Math.min(smallest, bytes);
          return bytes;
        }, { signal, minimumBytes: minimum, onAttempt: attempts => progress?.((round + attempts / MAX_TARGET_ATTEMPTS) / count) });
      } else {
        smallest = await encode(quality);
      }
      if (nearest?.meetsRange || maximum === null || smallest <= maximum || round === count - 1) break;
      const scale = Math.min(0.87, Math.max(0.32, Math.sqrt(maximum / smallest) * 0.93));
      const smaller = { width: Math.max(1, Math.floor(box.width * scale)), height: Math.max(1, Math.floor(box.height * scale)) };
      if (smaller.width === box.width && smaller.height === box.height) break;
      box = smaller;
    }
    signal?.throwIfAborted();
    if (!nearest) throw new Error("No image could be encoded.");
    if (wide && !await hasColorProfile(nearest.blob)) {
      canvas.width = canvas.height = 0;
      return await inSrgb();
    }
    const header = await readImageSize(nearest.blob);
    if (header?.width !== nearest.width || header.height !== nearest.height || header.format !== format) throw new Error("The encoded image did not pass validation.");
    progress?.(1);
    return nearest;
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function resizePhoto(file: File, options: ResizeOptions, signal?: AbortSignal, progress?: (fraction: number) => void) {
  signal?.throwIfAborted();
  const bitmap = await decodePhoto(file);
  try {
    return await resizeBitmap(bitmap, options, signal, progress);
  } finally {
    bitmap.close();
  }
}

import { encodeCanvas } from "@/core/image-encode/encode";
import { decodePhoto } from "@/core/image-encode/photo-input";
import { assertRasterSize } from "@/core/conversion/raster";
import { FIT_PT_PER_PX, PAPER } from "./geometry";
import { assemblePdf, type EncodedPage } from "./render-pdf";
import { searchableSourceFromResult, type SearchableTextSource } from "./searchable-text";
import { validatePdf } from "./document-client";
import { BatchError } from "./batch-intake";

export interface PhotoPage { file: File; rotation: number }
export interface PhotoPdfOptions {
  paper: "a4" | "a3" | "letter" | "original" | "custom";
  orientation: "auto" | "portrait" | "landscape";
  margin: number;
  fit: "fit" | "fill" | "stretch";
  width: number;
  height: number;
  quality: number;
  grayscale: boolean;
  searchable: boolean;
}
const A3 = { w: 841.89, h: 1190.55 };
const PX_PER_PT = 1 / FIT_PT_PER_PX;
const PAPER_DENSITY = 2;

export function photoPageLayout(width: number, height: number, options: PhotoPdfOptions) {
  const margin = options.margin * 72 / 25.4;
  let paper = options.paper === "original"
    ? { w: width * FIT_PT_PER_PX + 2 * margin, h: height * FIT_PT_PER_PX + 2 * margin }
    : options.paper === "custom" ? { w: options.width * 72 / 25.4, h: options.height * 72 / 25.4 }
      : options.paper === "a3" ? A3 : PAPER[options.paper];
  const landscape = options.orientation === "landscape" || (options.orientation === "auto" && width > height);
  if (options.paper !== "original" && (paper.w > paper.h) !== landscape) paper = { w: paper.h, h: paper.w };
  if (![paper.w, paper.h, margin].every(Number.isFinite) || margin < 0 || Math.min(paper.w, paper.h) <= margin * 2 || Math.max(paper.w, paper.h) > 14_400) {
    throw new BatchError("Check the paper dimensions and margins. Margins must leave space for the image.");
  }
  const density = options.paper === "original" ? PX_PER_PT : PAPER_DENSITY;
  return { paper, width: Math.round(paper.w * density), height: Math.round(paper.h * density), margin: Math.round(margin * density) };
}

async function rasterizePhoto(page: PhotoPage, options: PhotoPdfOptions, signal: AbortSignal, preview: boolean) {
  signal.throwIfAborted();
  const bitmap = await decodePhoto(page.file);
  const canvas = document.createElement("canvas");
  try {
    signal.throwIfAborted();
    const sideways = page.rotation % 180 !== 0;
    const width = sideways ? bitmap.height : bitmap.width;
    const height = sideways ? bitmap.width : bitmap.height;
    const geometry = photoPageLayout(width, height, options);
    const scale = preview ? Math.min(1, 420 / Math.max(geometry.width, geometry.height)) : 1;
    canvas.width = Math.max(1, Math.round(geometry.width * scale));
    canvas.height = Math.max(1, Math.round(geometry.height * scale));
    assertRasterSize(canvas.width, canvas.height);
    const margin = geometry.margin * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not allocate the document page.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const innerW = canvas.width - 2 * margin;
    const innerH = canvas.height - 2 * margin;
    if (innerW <= 0 || innerH <= 0) throw new BatchError("Reduce the margins for this page size.");
    const factor = options.fit === "fill" ? Math.max(innerW / width, innerH / height) : Math.min(innerW / width, innerH / height);
    const drawW = options.fit === "stretch" ? innerW : width * factor;
    const drawH = options.fit === "stretch" ? innerH : height * factor;
    ctx.beginPath();
    ctx.rect(margin, margin, innerW, innerH);
    ctx.clip();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(page.rotation * Math.PI / 180);
    ctx.imageSmoothingQuality = "high";
    if (options.grayscale) {
      if (!("filter" in ctx)) throw new BatchError("Document enhancement is unavailable in this browser.");
      ctx.filter = "grayscale(1) contrast(1.12)";
    }
    const rotatedW = sideways ? drawH : drawW;
    const rotatedH = sideways ? drawW : drawH;
    ctx.drawImage(bitmap, -rotatedW / 2, -rotatedH / 2, rotatedW, rotatedH);
    const blob = await encodeCanvas(canvas, "jpeg", options.quality);
    signal.throwIfAborted();
    if (!blob || blob.type !== "image/jpeg") throw new Error("Could not encode the document page.");
    return { blob, width: canvas.width, height: canvas.height, paper: geometry.paper };
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0;
  }
}

export async function previewPhotoPage(page: PhotoPage, options: PhotoPdfOptions, signal: AbortSignal) {
  return (await rasterizePhoto(page, options, signal, true)).blob;
}

export async function createPhotoDocument(
  pages: PhotoPage[], options: PhotoPdfOptions, signal: AbortSignal, progress: (fraction: number, label?: string) => void,
) {
  if (!pages.length || pages.length > 24) throw new Error("Choose 1–24 images for a document.");
  if (!Number.isFinite(options.quality) || options.quality < 0.5 || options.quality > 1) throw new Error("Choose an image quality between 50 and 100%.");
  const encoded: EncodedPage[] = [];
  const text: SearchableTextSource[] = [];
  const paper: { w: number; h: number }[] = [];
  const ocr = options.searchable ? (await import("@/core/ocr/ocr-service")).createOcrService() : null;
  let retained = 0;
  try {
    for (const [index, page] of pages.entries()) {
      signal.throwIfAborted();
      const raster = await rasterizePhoto(page, options, signal, false);
      retained += raster.blob.size;
      if (retained > 60_000_000) throw new Error("The encoded pages exceed the safe document size. Use fewer pages or lower quality.");
      paper.push(raster.paper);
      encoded.push({ imageWidth: raster.width, imageHeight: raster.height, format: "jpeg",
        slice: { imageIndex: index, y0: 0, y1: raster.height, fitScale: 1 },
        tiles: [{ y0: 0, y1: raster.height, bytes: new Uint8Array(await raster.blob.arrayBuffer()) }] });
      if (ocr) {
        const recognized = await ocr.extract(raster.blob, { languages: ["eng"], signal, onProgress: (f) => progress((index + f) / pages.length * 0.85, `Reading text on page ${index + 1}`) });
        text.push(searchableSourceFromResult(index, recognized));
      }
      progress((index + 1) / pages.length * 0.85, `Prepared page ${index + 1} of ${pages.length}`);
    }
    const blob = await assemblePdf(encoded, pages.length, {
      setup: { paper: "fit", marginPt: 0, orientation: "portrait" }, imageFormat: "jpeg", signal, searchableText: text, exactPageSizes: paper,
    });
    await validatePdf(blob, pages.length, signal);
    return { blob, textFound: text.some(page => page.lines.length > 0) };
  } finally { await ocr?.dispose(); }
}

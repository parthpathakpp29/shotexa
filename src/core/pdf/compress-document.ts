import type { PDFDocument } from "pdf-lib";
import { encodeCanvas } from "@/core/image-encode/encode";
import { readImageSize } from "@/core/image/image-size";
import { loadLocalDocument, saveLocalPdf } from "./local-documents";

export interface CompressionOptions { mode: "structure" | "images"; quality: number; /** Whole bytes, or null when no maximum was requested. */ target: number | null }
export interface CompressedDocument { blob: Blob; pages: number; recompressed: number; reusedOriginal: boolean }

function hasProfileOrOrientation(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let start = 2; start + 4 < view.byteLength;) {
    if (bytes[start] !== 255) return true;
    const marker = bytes[start + 1];
    if (marker === 0xda) return false; // Start of Scan
    // APP1 usually carries EXIF or XMP, APP2 can carry ICC, and APP14 can
    // identify a nonstandard component transform. Preserve those streams.
    if ([0xe1, 0xe2, 0xee].includes(marker)) return true;
    const length = view.getUint16(start + 2);
    if (length < 2) return true;
    start += 2 + length;
  }
  return true;
}

async function recompressImages(doc: PDFDocument, quality: number, signal: AbortSignal | undefined, progress: (fraction: number) => void) {
  const { PDFName, PDFRawStream, PDFNumber } = await import("pdf-lib");
  const name = PDFName.of;
  const objects = doc.context.enumerateIndirectObjects();
  let count = 0;
  for (const [i, [ref, object]] of objects.entries()) {
    signal?.throwIfAborted();
    if (!(object instanceof PDFRawStream)) continue;
    const dict = object.dict;
    // Direct RGB JPEGs without custom decoding, masks or alternate color spaces can be
    // substituted with an equivalent JPEG stream without altering page paint operators.
    if (dict.get(name("Subtype")) !== name("Image") || dict.get(name("Filter")) !== name("DCTDecode") ||
      dict.get(name("ColorSpace")) !== name("DeviceRGB") ||
      ["Decode", "DecodeParms", "Mask", "SMask", "ImageMask", "Alternates", "Intent"].some(key => dict.has(name(key)))) continue;
    const bpc = dict.get(name("BitsPerComponent"));
    const w = dict.get(name("Width"));
    const h = dict.get(name("Height"));
    const compressed = object.getContents();
    if (!(bpc instanceof PDFNumber) || bpc.asNumber() !== 8 || !(w instanceof PDFNumber) || !(h instanceof PDFNumber) || compressed.length < 8192 || hasProfileOrOrientation(compressed)) continue;
    const blob = new Blob([new Uint8Array(compressed)], { type: "image/jpeg" });
    const header = await readImageSize(blob);
    if (!header || header.format !== "jpeg" || header.width !== w.asNumber() || header.height !== h.asNumber() ||
      header.width * header.height > 16_000_000 || Math.max(header.width, header.height) > 8192) continue;

    const bitmap = await createImageBitmap(blob).catch(() => null);
    if (!bitmap) continue;
    const canvas = typeof OffscreenCanvas === "function" ? new OffscreenCanvas(header.width, header.height) : document.createElement("canvas");
    try {
      // Embedded JPEG metadata can carry an EXIF transform. Skip those when orientation
      // changes dimensions since the PDF relies on the original image coordinate system.
      if (bitmap.width !== header.width || bitmap.height !== header.height) continue;
      canvas.width = header.width;
      canvas.height = header.height;
      const ctx = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
      if (!ctx) continue;
      ctx.drawImage(bitmap, 0, 0);
      const replacement = await encodeCanvas(canvas, "jpeg", quality);
      signal?.throwIfAborted();
      if (!replacement || replacement.type !== "image/jpeg" || replacement.size >= blob.size) continue;
      const replacementBytes = new Uint8Array(await replacement.arrayBuffer());
      const dictionary = dict.clone(doc.context);
      dictionary.set(name("Length"), PDFNumber.of(replacementBytes.length));
      doc.context.assign(ref, PDFRawStream.of(dictionary, replacementBytes));
      count++;
    } finally {
      canvas.width = canvas.height = 0;
      bitmap.close();
    }
    progress(i / objects.length);
  }
  return count;
}

export async function compressLocalDocument(file: File, options: CompressionOptions, signal: AbortSignal | undefined, progress: (fraction: number) => void): Promise<CompressedDocument> {
  const { target } = options;
  if (target !== null && (!Number.isSafeInteger(target) || target <= 0)) throw new Error("Enter a valid maximum size of at least 1 byte.");
  const { doc, pages } = await loadLocalDocument(file, signal);
  const structural = await saveLocalPdf(doc, signal);
  const best = structural.size < file.size ? structural : file;
  progress(0.35);
  if (options.mode !== "images" || (target !== null && best.size <= target)) return { blob: best, pages, recompressed: 0, reusedOriginal: best === file };
  const qualities = target !== null && options.quality > 0.5 ? [options.quality, 0.5] : [options.quality];
  let result = { blob: best, pages, recompressed: 0, reusedOriginal: best === file };
  for (const [index, quality] of qualities.entries()) {
    const candidate = index === 0 ? doc : (await loadLocalDocument(file, signal)).doc;
    const recompressed = await recompressImages(candidate, quality, signal, fraction => progress(0.35 + 0.55 * (index + fraction) / qualities.length));
    if (recompressed) {
      const blob = await saveLocalPdf(candidate, signal);
      if (blob.size < result.blob.size) result = { blob, pages, recompressed, reusedOriginal: false };
    }
    if (target !== null && result.blob.size <= target) break;
  }
  return result;
}

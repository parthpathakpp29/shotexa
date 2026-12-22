import { readImageSize } from "@/core/image/image-size";
import { decodePhoto } from "@/core/image-encode/photo-input";
import { encodeCanvas } from "@/core/image-encode/encode";

export interface QrDesign {
  foreground: string;
  background: string;
  shape: "square" | "dots" | "rounded";
  correction: "medium" | "quartile" | "high";
  pixels: number;
  logo?: Blob;
}
export interface QrImage {
  png: Blob;
  svg: Blob;
  width: number;
  valid: boolean;
}

function lightness(value: string) {
  if (!/^#[a-f0-9]{6}$/i.test(value)) throw new Error("Use a six-digit hex color.");
  const channels = value.slice(1).match(/../g)!.map(hex => {
    const number = parseInt(hex, 16) / 255;
    return number <= 0.04045 ? number / 12.92 : ((number + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

export async function generateQr(payload: string, design: QrDesign, signal?: AbortSignal): Promise<QrImage> {
  const length = new TextEncoder().encode(payload).length;
  if (!length || length > 1000) throw new Error("Keep QR content under 1,000 UTF-8 bytes. Shorter values scan more easily.");
  if ((lightness(design.background) + 0.05) / (lightness(design.foreground) + 0.05) < 7) throw new Error("Use dark modules on a light background with more contrast.");
  const [{ default: encode, _alignmentPatterns }, { default: scan }] = await Promise.all([import("qr"), import("jsqr")]);
  signal?.throwIfAborted();
  const quiet = 4;
  const data = encode(payload, "raw", { ecc: design.logo ? "high" : design.correction, border: quiet });
  const items = data.length;
  const size = items - quiet * 2;
  const canvas = document.createElement("canvas");
  const logoCanvas = document.createElement("canvas");
  const resolution = Math.max(4, Math.round(design.pixels / items));
  canvas.width = canvas.height = items * resolution;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not draw the QR code.");
  const positions = _alignmentPatterns((size - 17) / 4);
  const isFunctional = (x: number, y: number) => (
    (y < 9 && (x < 9 || x >= size - 8)) || (x < 9 && y >= size - 8) || x === 6 || y === 6 ||
    (y < 6 && x >= size - 11) || (x < 6 && y >= size - 11) ||
    positions.some(ax => Math.abs(ax - x) <= 2 && positions.some(ay => Math.abs(ay - y) <= 2))
  );
  let logo: ImageBitmap | undefined;
  try {
    ctx.fillStyle = design.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(resolution, resolution);
    ctx.fillStyle = design.foreground;
    const paths: string[] = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!data[y + quiet][x + quiet]) continue;
        const left = x + quiet;
        const top = y + quiet;
        if (design.shape === "square" || isFunctional(x, y)) {
          ctx.fillRect(left, top, 1, 1);
          paths.push(`<rect x="${left}" y="${top}" width="1" height="1"/>`);
        } else if (design.shape === "dots") {
          ctx.beginPath();
          ctx.arc(left + 0.5, top + 0.5, 0.47, 0, 2 * Math.PI);
          ctx.fill();
          paths.push(`<circle cx="${left + 0.5}" cy="${top + 0.5}" r=".47"/>`);
        } else {
          ctx.beginPath();
          ctx.roundRect(left, top, 1, 1, 0.22);
          ctx.fill();
          paths.push(`<rect x="${left}" y="${top}" width="1" height="1" rx=".22"/>`);
        }
      }
    }
    let mark = "";
    if (design.logo) {
      if (design.logo.size > 2_000_000) throw new Error("Choose a logo under 2 MB.");
      logo = await decodePhoto(design.logo);
      signal?.throwIfAborted();
      const area = Math.max(3, Math.floor(size * 0.14) | 1);
      const start = (items - area) / 2;
      if (Array.from({ length: area }, (_, i) => i).some(y => Array.from({ length: area }, (_, i) => i).some(x => isFunctional(x + start - quiet, y + start - quiet)))) {
        throw new Error("This code places a required alignment pattern under the logo. Shorten the content or remove the logo.");
      }
      const scale = (area - 0.7) / Math.max(logo.width, logo.height);
      const w = logo.width * scale;
      const h = logo.height * scale;
      const x = (items - w) / 2;
      const y = (items - h) / 2;
      logoCanvas.width = Math.max(1, Math.round(w * 12));
      logoCanvas.height = Math.max(1, Math.round(h * 12));
      const logoCtx = logoCanvas.getContext("2d");
      if (!logoCtx) throw new Error("Could not rasterize the logo.");
      logoCtx.drawImage(logo, 0, 0, logoCanvas.width, logoCanvas.height);
      ctx.fillStyle = design.background;
      ctx.fillRect(start, start, area, area);
      ctx.drawImage(logoCanvas, x, y, w, h);
      mark = `<rect x="${start}" y="${start}" width="${area}" height="${area}" fill="${design.background}"/><image x="${x}" y="${y}" width="${w}" height="${h}" href="${logoCanvas.toDataURL("image/png")}"/>`;
    }
    signal?.throwIfAborted();
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const decoded = scan(pixels.data, pixels.width, pixels.height, { inversionAttempts: "dontInvert" });
    const png = await encodeCanvas(canvas, "png");
    if (!png || (await readImageSize(png))?.width !== canvas.width) throw new Error("The exported QR image could not be verified.");
    const svg = new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${items} ${items}" width="${canvas.width}" height="${canvas.height}"><rect width="${items}" height="${items}" fill="${design.background}"/><g fill="${design.foreground}">${paths.join("")}</g>${mark}</svg>`], { type: "image/svg+xml" });
    return { png, svg, width: canvas.width, valid: decoded?.data === payload };
  } finally {
    canvas.width = canvas.height = logoCanvas.width = logoCanvas.height = 0;
    logo?.close();
  }
}

export async function scanQrPixels(source: CanvasImageSource, width: number, height: number, longest = 1280) {
  const { default: scan } = await import("jsqr");
  if (width < 1 || height < 1) return null;
  const scale = Math.min(1, longest / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  try {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not read pixels from the source.");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return scan(image.data, image.width, image.height, { inversionAttempts: "attemptBoth" })?.data ?? null;
  } finally { canvas.width = canvas.height = 0; }
}

export async function scanQrPhoto(file: File, signal: AbortSignal) {
  const bitmap = await decodePhoto(file);
  try {
    signal.throwIfAborted();
    const result = await scanQrPixels(bitmap, bitmap.width, bitmap.height);
    signal.throwIfAborted();
    if (result !== null || Math.max(bitmap.width, bitmap.height) <= 1280) return result;
    // Await here so the bitmap stays open until the sharper second pass has read it.
    return await scanQrPixels(bitmap, bitmap.width, bitmap.height, 2048);
  } finally { bitmap.close(); }
}

export async function printQrSheet(codes: { name: string; png: Blob }[], signal: AbortSignal) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const [index, code] of codes.entries()) {
    signal.throwIfAborted();
    const single = codes.length === 1;
    const position = index % 6;
    const page = position === 0 ? doc.addPage([595.28, 841.89]) : doc.getPage(doc.getPageCount() - 1);
    const image = await doc.embedPng(await code.png.arrayBuffer());
    const side = single ? 300 : 180;
    const x = single ? (595.28 - side) / 2 : 57 + (position % 2) * 299;
    const y = single ? (841.89 - side) / 2 : 589 - Math.floor(position / 2) * 251;
    page.drawImage(image, { x, y, width: side, height: side });
    const label = code.name.replace(/[^ -~]/g, "").slice(0, 30);
    if (label) page.drawText(label, { x, y: y - 16, size: 11, font, color: rgb(0.1, 0.1, 0.1) });
  }
  return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}

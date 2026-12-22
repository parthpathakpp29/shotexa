import { assertRasterSize } from "./raster";
import { resizeBitmap, type ResizeOptions } from "@/core/image-encode/advanced-resize";

const readKind = (view: DataView, start: number) => String.fromCharCode(...Array.from({ length: 4 }, (_, index) => view.getUint8(start + index)));

export function inspectHeic(container: ArrayBuffer) {
  const view = new DataView(container);
  if (view.byteLength < 16 || readKind(view, 4) !== "ftyp") throw new Error("This is not a HEIC or HEIF image.");
  const brandEnd = view.getUint32(0);
  if (brandEnd < 16 || brandEnd > view.byteLength || brandEnd > 4096) throw new Error("The HEIC file header is malformed.");
  const brands = [readKind(view, 8)];
  for (let offset = 16; offset + 4 <= brandEnd; offset += 4) brands.push(readKind(view, offset));
  if (brands.some(kind => /^(hevc|hevx|msf1|avif|avis)$/.test(kind))) throw new Error("This converter supports HEIC still photos. Sequences and other HEIF codecs are unsupported.");
  if (!brands.some(kind => /^(heic|heix)$/.test(kind))) throw new Error("This HEIF file uses an unsupported codec.");
  let hasSize = false;
  let hasEightBit = false;
  let seen = 0;
  function inspect(start: number, end: number, depth: number) {
    if (depth > 5) throw new Error("The HEIC metadata is too deeply nested.");
    for (let at = start; at + 8 <= end;) {
      let length = view.getUint32(at);
      const kind = readKind(view, at + 4);
      let header = 8;
      if (length === 1) {
        if (at + 16 > end || view.getUint32(at + 8) !== 0) throw new Error("This HEIC file exceeds the safe size limit.");
        length = view.getUint32(at + 12);
        header = 16;
      } else if (length === 0) length = end - at;
      if (++seen > 4096 || length < header || at + length > end) throw new Error("The HEIC container is malformed.");
      const inner = at + header;
      const limit = at + length;
      if (kind === "moov" || kind === "trak") throw new Error("HEIC sequences and movies are unsupported.");
      if (kind === "meta" || kind === "iprp" || kind === "ipco") inspect(inner + (kind === "meta" ? 4 : 0), limit, depth + 1);
      if (kind === "ispe" && inner + 12 <= limit) {
        assertRasterSize(view.getUint32(inner + 4), view.getUint32(inner + 8));
        hasSize = true;
      }
      if (kind === "hvcC" && inner + 19 <= limit) {
        if ((view.getUint8(inner + 17) & 7) || (view.getUint8(inner + 18) & 7)) throw new Error("High bit-depth and HDR HEIC photos are unsupported.");
        hasEightBit = true;
      }
      if (kind === "colr" && inner + 4 <= limit) {
        const color = readKind(view, inner);
        if (color !== "nclx" || inner + 11 > limit || view.getUint16(inner + 4) !== 1 || ![1, 13].includes(view.getUint16(inner + 6))) {
          throw new Error("This HEIC color profile cannot be preserved by the browser export.");
        }
      }
      at = limit;
    }
  }
  inspect(0, view.byteLength, 0);
  if (!hasSize || !hasEightBit) throw new Error("The HEIC file does not expose a supported 8-bit image configuration.");
}

export async function convertNativeHeic(file: File, options: ResizeOptions, signal: AbortSignal, report: (value: number) => void) {
  if (file.size > 25_000_000 || file.size < 16) throw new Error("Choose a HEIC file under 25 MB.");
  inspectHeic(await file.arrayBuffer());
  signal.throwIfAborted();
  const source = file.slice(0, file.size, "image/heic");
  const url = URL.createObjectURL(source);
  const image = new Image();
  const cancel = () => { image.removeAttribute("src"); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    image.src = url;
    await image.decode().catch(() => {
      signal.throwIfAborted();
      throw new Error("This browser could not decode this HEIC file. Try Safari on a supported Apple device or export JPEG from Photos.");
    });
    signal.throwIfAborted();
    assertRasterSize(image.naturalWidth, image.naturalHeight);
    const bitmap = await createImageBitmap(image);
    try {
      return await resizeBitmap(bitmap, options, signal, report);
    } finally {
      bitmap.close();
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
    URL.revokeObjectURL(url);
  }
}

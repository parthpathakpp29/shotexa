import { crc32 } from "@/core/metadata/bytes";

/** Write the user's print density into JPEG JFIF or PNG pHYs, preserving encoded pixels. */
export async function withPrintDensity(blob: Blob, dpi: number): Promise<Blob> {
  if (blob.type === "image/jpeg") {
    const head = new Uint8Array(await blob.slice(0, 20).arrayBuffer());
    if (head[0] !== 255 || head[1] !== 216) return blob;
    const existing = head[2] === 255 && head[3] === 224 && head.length === 20 && String.fromCharCode(...head.slice(6, 11)) === "JFIF\0";
    if (existing) {
      head[13] = 1;
      const view = new DataView(head.buffer);
      view.setUint16(14, Math.round(dpi));
      view.setUint16(16, Math.round(dpi));
      return new Blob([head, blob.slice(head.length)], { type: blob.type });
    }
    const marker = Uint8Array.of(255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0);
    const view = new DataView(marker.buffer);
    view.setUint16(12, Math.round(dpi));
    view.setUint16(14, Math.round(dpi));
    return new Blob([blob.slice(0, 2), marker, blob.slice(2)], { type: blob.type });
  }
  if (blob.type !== "image/png") return blob;
  const header = new DataView(await blob.slice(0, 65536).arrayBuffer());
  if (header.byteLength < 33 || header.getUint32(12) !== 0x49484452) return blob;
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  const pixelsPerMetre = Math.round(dpi / 0.0254);
  view.setUint32(0, 9);
  view.setUint32(4, 0x70485973); // pHYs
  view.setUint32(8, pixelsPerMetre);
  view.setUint32(12, pixelsPerMetre);
  chunk[16] = 1;
  view.setUint32(17, crc32([chunk.subarray(4, 17)]));
  for (let offset = 33; offset + 12 <= header.byteLength;) {
    const length = header.getUint32(offset);
    const type = header.getUint32(offset + 4);
    if (type === 0x70485973 && length === 9) return new Blob([blob.slice(0, offset), chunk, blob.slice(offset + 21)], { type: blob.type });
    if (type === 0x49444154) break; // IDAT
    offset += length + 12;
  }
  return new Blob([blob.slice(0, 33), chunk, blob.slice(33)], { type: blob.type });
}

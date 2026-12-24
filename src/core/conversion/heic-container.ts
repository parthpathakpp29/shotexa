import { assertRasterSize, MAX_RASTER_PIXELS } from "./raster";

interface Box { kind: string; start: number; end: number }

const MALFORMED = "The HEIC container is malformed.";
const readKind = (view: DataView, start: number) => String.fromCharCode(...Array.from({ length: 4 }, (_, index) => view.getUint8(start + index)));

function readBoxes(view: DataView, start: number, end: number): Box[] {
  const boxes: Box[] = [];
  for (let at = start; at + 8 <= end;) {
    let length = view.getUint32(at);
    let header = 8;
    if (length === 1) {
      if (at + 16 > end || view.getUint32(at + 8) !== 0) throw new Error("This HEIC file exceeds the safe size limit.");
      length = view.getUint32(at + 12);
      header = 16;
    } else if (length === 0) length = end - at;
    if (boxes.length >= 4096 || length < header || at + length > end) throw new Error(MALFORMED);
    boxes.push({ kind: readKind(view, at + 4), start: at + header, end: at + length });
    at += length;
  }
  return boxes;
}

/** Sequential reader that cannot leave its box. */
function fields(view: DataView, { start, end }: Box) {
  let at = start;
  return {
    more: () => at < end,
    read(size: 1 | 2 | 4) {
      if (at + size > end) throw new Error(MALFORMED);
      const value = size === 1 ? view.getUint8(at) : size === 2 ? view.getUint16(at) : view.getUint32(at);
      at += size;
      return value;
    },
  };
}

/** The items that make up the main photo: the primary item and, for a grid, its tiles. */
function mainItems(view: DataView, meta: Box[]) {
  const find = (kind: string) => meta.find(box => box.kind === kind);
  const primaryBox = find("pitm");
  const infoBox = find("iinf");
  if (!primaryBox || !infoBox) throw new Error(MALFORMED);
  const primaryFields = fields(view, primaryBox);
  const primary = primaryFields.read(4) >>> 24 ? primaryFields.read(4) : primaryFields.read(2);

  const types = new Map<number, string>();
  for (const info of readBoxes(view, infoBox.start + (view.getUint8(infoBox.start) ? 8 : 6), infoBox.end)) {
    const version = view.getUint8(info.start);
    if (info.kind !== "infe" || version < 2) continue;
    const wide = version > 2;
    types.set(wide ? view.getUint32(info.start + 4) : view.getUint16(info.start + 4), readKind(view, info.start + (wide ? 10 : 8)));
  }

  const parts = new Map<number, number[]>();
  const references = find("iref");
  if (references) {
    const idSize = view.getUint8(references.start) ? 4 : 2;
    for (const reference of readBoxes(view, references.start + 4, references.end)) {
      if (reference.kind !== "dimg") continue;
      const reader = fields(view, reference);
      const from = reader.read(idSize);
      parts.set(from, Array.from({ length: reader.read(2) }, () => reader.read(idSize)));
    }
  }

  const items = new Set([primary]);
  for (const id of items) {
    const type = types.get(id);
    if (type === "grid" || type === "iden" || type === "iovl") parts.get(id)?.forEach(part => items.add(part));
    else if (type !== "hvc1") throw new Error("The main photo in this HEIC file uses an unsupported codec.");
  }
  return { primary, items };
}

function itemProperties(view: DataView, meta: Box[]) {
  const container = meta.find(box => box.kind === "iprp");
  if (!container) throw new Error(MALFORMED);
  const boxes = readBoxes(view, container.start, container.end);
  const store = boxes.find(box => box.kind === "ipco");
  const properties = store ? readBoxes(view, store.start, store.end) : [];
  const byItem = new Map<number, Box[]>();
  for (const box of boxes) {
    if (box.kind !== "ipma") continue;
    const reader = fields(view, box);
    const header = reader.read(4);
    const idSize = header >>> 24 ? 4 : 2;
    const wideIndex = (header & 1) === 1;
    for (let left = reader.read(4); left > 0; left--) {
      const id = reader.read(idSize);
      const own = byItem.get(id) ?? [];
      for (let count = reader.read(1); count > 0; count--) {
        const index = wideIndex ? reader.read(2) & 0x7fff : reader.read(1) & 0x7f;
        if (index > properties.length) throw new Error(MALFORMED);
        if (index) own.push(properties[index - 1]);
      }
      byItem.set(id, own);
    }
  }
  return byItem;
}

/** True when the colours need more than sRGB. Throws for colours the exports cannot represent. */
function isWideColor(view: DataView, { start, end }: Box): boolean {
  const kind = readKind(view, start);
  if (kind === "nclx") {
    const primaries = view.getUint16(start + 4);
    const transfer = view.getUint16(start + 6);
    if (transfer === 16 || transfer === 18) throw new Error("High bit-depth and HDR HEIC photos are unsupported.");
    // 1 = BT.709/sRGB, 12 = Display P3; transfer 1 and 13 are the SDR curves used with them.
    if ((primaries === 1 || primaries === 12) && (transfer === 1 || transfer === 13)) return primaries === 12;
  }
  if (kind === "prof" || kind === "rICC") {
    const profile = start + 4;
    const size = end - profile;
    if (size >= 128 && view.getUint32(profile) >= 128 && view.getUint32(profile) <= size
      && readKind(view, profile + 16) === "RGB " && readKind(view, profile + 36) === "acsp") return true;
  }
  throw new Error("This HEIC photo uses a colour profile that cannot be preserved. Export it as JPEG from Photos instead.");
}

function inspectContainer(view: DataView): { wide: boolean } {
  if (view.byteLength < 16 || readKind(view, 4) !== "ftyp") throw new Error("This is not a HEIC or HEIF image.");
  const brandEnd = view.getUint32(0);
  if (brandEnd < 16 || brandEnd > view.byteLength || brandEnd > 4096) throw new Error("The HEIC file header is malformed.");
  const brands = [readKind(view, 8)];
  for (let offset = 16; offset + 4 <= brandEnd; offset += 4) brands.push(readKind(view, offset));
  if (brands.some(kind => /^(hevc|hevx|msf1|avif|avis)$/.test(kind))) throw new Error("This converter supports HEIC still photos. Sequences and other HEIF codecs are unsupported.");
  if (!brands.some(kind => /^(heic|heix)$/.test(kind))) throw new Error("This HEIF file uses an unsupported codec.");

  const top = readBoxes(view, 0, view.byteLength);
  if (top.some(box => box.kind === "moov")) throw new Error("HEIC sequences and movies are unsupported.");
  const metaBox = top.find(box => box.kind === "meta");
  if (!metaBox) throw new Error(MALFORMED);
  const meta = readBoxes(view, metaBox.start + 4, metaBox.end);
  const { primary, items } = mainItems(view, meta);
  const byItem = itemProperties(view, meta);

  let hasSize = false;
  let hasEightBit = false;
  let wide = false;
  for (const id of items) {
    for (const property of byItem.get(id) ?? []) {
      if (property.kind === "ispe") {
        const width = view.getUint32(property.start + 4);
        const height = view.getUint32(property.start + 8);
        if (width * height > MAX_RASTER_PIXELS) {
          throw new Error("This photo is larger than 24 MP, the most this converter can process safely. Export a smaller JPEG from Photos, or take the photo at 24 MP or 12 MP.");
        }
        assertRasterSize(width, height);
        hasSize ||= id === primary;
      } else if (property.kind === "hvcC") {
        if ((view.getUint8(property.start + 17) & 7) || (view.getUint8(property.start + 18) & 7)) throw new Error("High bit-depth and HDR HEIC photos are unsupported.");
        hasEightBit = true;
      } else if (property.kind === "colr" && isWideColor(view, property)) wide = true;
    }
  }
  if (!hasSize || !hasEightBit) throw new Error("The HEIC file does not expose a supported 8-bit image configuration.");
  return { wide };
}

/**
 * Checks the main photo before the browser decodes it. HDR gain maps, depth maps and other companion
 * images are ignored: the browser never draws them, and iPhones store them in formats of their own.
 */
export function inspectHeic(container: ArrayBuffer): { wide: boolean } {
  try {
    return inspectContainer(new DataView(container));
  } catch (cause) {
    if (cause instanceof RangeError) throw new Error(MALFORMED);
    throw cause;
  }
}

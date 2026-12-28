/**
 * Lossless PNG recompression.
 *
 * A browser canvas re-encodes PNG for speed, not size, so a screenshot that is already a normal
 * PNG usually comes back larger. This reads the stored samples, writes them again with several
 * row-filter strategies and keeps the smallest file. Samples, bit depth, palette, transparency
 * and colour profile are carried over exactly: nothing goes through a canvas, so there is no
 * alpha premultiplication and no colour conversion.
 *
 * The original image data is always one of the candidates. A PNG that is already compact can
 * therefore never come back larger than it went in.
 *
 * Text, EXIF, timestamps and private chunks are not copied, as with every other export.
 */
import { concat, crc32, u32be, writeU32be } from "@/core/metadata/bytes";
import { readExif } from "@/core/metadata/exif";
import { walkPng } from "@/core/metadata/png";

export interface PngOptimizeOptions {
  signal?: { readonly aborted: boolean };
  /** Lets a main-thread caller stay responsive; workers do not need it. */
  yieldBetweenBatches?: () => Promise<void>;
  onProgress?: (progress: number) => void;
}

type Strategy = "none" | "sub" | "adaptive";
type Bytes = Uint8Array<ArrayBuffer>;

/** Chunks needed to show the same picture at the same physical size. None describes the user. */
const KEEP = new Set(["PLTE", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "mDCv", "cLLi", "sBIT", "bKGD", "pHYs"]);
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
const BATCH_BYTES = 256 * 1024;
const IDAT = new Uint8Array([0x49, 0x44, 0x41, 0x54]);
const IEND = new Uint8Array([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

const total = (parts: readonly Uint8Array[]) => parts.reduce((sum, part) => sum + part.length, 0);
const paeth = (a: number, b: number, c: number) => {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** Undo a stored row filter in place. False if the filter type is not one PNG defines. */
export function unfilterRow(type: number, row: Uint8Array, previous: Uint8Array, bpp: number): boolean {
  const n = row.length;
  if (type === 0) return true;
  if (type === 1) for (let i = bpp; i < n; i++) row[i] += row[i - bpp];
  else if (type === 2) for (let i = 0; i < n; i++) row[i] += previous[i];
  else if (type === 3) for (let i = 0; i < n; i++) row[i] += ((i >= bpp ? row[i - bpp] : 0) + previous[i]) >> 1;
  else if (type === 4) for (let i = 0; i < n; i++) row[i] += i >= bpp ? paeth(row[i - bpp], previous[i], previous[i - bpp]) : previous[i];
  else return false;
  return true;
}

/** Writes the filter byte and the filtered row at `at`. `scratch` holds one row per PNG filter. */
function writeRow(strategy: Strategy, out: Uint8Array, at: number, row: Uint8Array, previous: Uint8Array, bpp: number, scratch: Uint8Array[]) {
  const n = row.length;
  if (strategy === "none") {
    out[at] = 0;
    out.set(row, at + 1);
    return;
  }
  if (strategy === "sub") {
    out[at] = 1;
    for (let i = 0; i < n; i++) out[at + 1 + i] = i >= bpp ? row[i] - row[i - bpp] : row[i];
    return;
  }
  // The usual heuristic for photographic rows: smallest sum of absolute differences.
  const [none, sub, up, average, predicted] = scratch;
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  for (let i = 0; i < n; i++) {
    const x = row[i], b = previous[i];
    const a = i >= bpp ? row[i - bpp] : 0, c = i >= bpp ? previous[i - bpp] : 0;
    none[i] = x;
    s0 += x < 128 ? x : 256 - x;
    let v = (sub[i] = (x - a) & 255);
    s1 += v < 128 ? v : 256 - v;
    v = up[i] = (x - b) & 255;
    s2 += v < 128 ? v : 256 - v;
    v = average[i] = (x - ((a + b) >> 1)) & 255;
    s3 += v < 128 ? v : 256 - v;
    v = predicted[i] = (x - paeth(a, b, c)) & 255;
    s4 += v < 128 ? v : 256 - v;
  }
  const sums = [s0, s1, s2, s3, s4];
  const best = sums.indexOf(Math.min(...sums));
  out[at] = best;
  out.set(scratch[best], at + 1);
}

/** One strategy being deflated. It stops as soon as it can no longer beat `limit`. */
class Candidate {
  readonly parts: Bytes[] = [];
  size = 0;
  dropped = false;
  private readonly writer: WritableStreamDefaultWriter<BufferSource>;
  private readonly drained: Promise<void>;

  constructor(readonly strategy: Strategy, private readonly limit: number) {
    const stream = new CompressionStream("deflate");
    this.writer = stream.writable.getWriter();
    const reader = stream.readable.getReader();
    // Drain concurrently, otherwise backpressure stalls the writes.
    this.drained = (async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;
        this.parts.push(value as Bytes);
        this.size += value.length;
        if (this.size >= this.limit) return this.drop();
      }
    })();
    this.drained.catch(() => undefined);
    this.writer.closed.catch(() => undefined);
  }

  drop() {
    if (this.dropped) return;
    this.dropped = true;
    this.parts.length = 0;
    void this.writer.abort().catch(() => undefined);
  }

  async write(batch: Bytes) {
    if (this.dropped) return;
    await this.writer.write(batch).catch((error) => { if (!this.dropped) throw error; });
  }

  async finish() {
    if (!this.dropped) await this.writer.close().catch((error) => { if (!this.dropped) throw error; });
    await this.drained.catch((error) => { if (!this.dropped) throw error; });
  }
}

/**
 * The smallest lossless rewrite of `png`, or null when it cannot be rewritten safely here
 * (interlaced, animated, rotated by EXIF, damaged, or no compression streams). Callers then
 * keep using the canvas path.
 */
export async function optimizePng(png: Blob, options: PngOptimizeOptions = {}): Promise<Blob | null> {
  if (typeof CompressionStream === "undefined" || typeof DecompressionStream === "undefined") return null;
  const candidates: Candidate[] = [];
  let source: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    const bytes = new Uint8Array(await png.arrayBuffer());
    const { chunks } = walkPng(bytes);
    const header = chunks[0].dataStart;
    const width = u32be(bytes, header), height = u32be(bytes, header + 4);
    const depth = bytes[header + 8], colour = bytes[header + 9];
    const channels = CHANNELS[colour];
    if (!width || !height || !channels || bytes[header + 10] || bytes[header + 11] || bytes[header + 12]) return null;

    const kept: Uint8Array[] = [];
    const data: Bytes[] = [];
    for (const chunk of chunks) {
      const body = bytes.subarray(chunk.dataStart, chunk.dataStart + chunk.length);
      if (chunk.type === "IDAT") data.push(body);
      else if (chunk.type === "IHDR" || KEEP.has(chunk.type)) kept.push(bytes.subarray(chunk.start, chunk.end));
      else if (chunk.type === "acTL") return null;
      else if (chunk.type === "eXIf" && (readExif(body, "PNG eXIf").orientation ?? 1) !== 1) return null;
      else if (chunk.type !== "IEND" && chunk.type.charCodeAt(0) < 97) return null; // unknown critical chunk
    }
    if (!data.length) return null;

    const bits = channels * depth;
    const stride = Math.ceil((width * bits) / 8);
    const bpp = Math.max(1, bits >> 3);
    const stored = total(data);
    // Filtering rarely helps palette or packed samples, where neighbouring bytes are unrelated.
    const strategies: Strategy[] = colour === 3 || depth < 8 ? ["none"] : ["none", "sub", "adaptive"];
    for (const strategy of strategies) candidates.push(new Candidate(strategy, stored));

    const rowsPerBatch = Math.max(1, Math.floor(BATCH_BYTES / (stride + 1)));
    const scratch = strategies.length > 1 ? Array.from({ length: 5 }, () => new Uint8Array(stride)) : [];
    let previous = new Uint8Array(stride);
    let row = new Uint8Array(stride);
    let filter = -1;
    let filled = 0;
    let done = 0;
    let batched = 0;
    let batches: Bytes[] = [];

    const flush = async () => {
      if (!batched) return;
      const length = batched * (stride + 1);
      await Promise.all(candidates.map((candidate, i) => candidate.write(batches[i].subarray(0, length))));
      batched = 0;
      options.onProgress?.(done / height);
      await options.yieldBetweenBatches?.();
    };

    source = new Blob(data).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
    for (;;) {
      const { done: ended, value } = await source.read();
      if (ended) break;
      if (options.signal?.aborted) return null;
      // Nothing can beat the stored data any more, so the remaining rows need no work.
      if (candidates.every((candidate) => candidate.dropped)) break;
      for (let offset = 0; offset < value.length;) {
        if (done === height) return null; // more samples than the header describes
        if (filter < 0) {
          filter = value[offset++];
          continue;
        }
        const take = Math.min(stride - filled, value.length - offset);
        row.set(value.subarray(offset, offset + take), filled);
        filled += take;
        offset += take;
        if (filled < stride) continue;
        if (!unfilterRow(filter, row, previous, bpp)) return null;
        if (!batched) batches = candidates.map(() => new Uint8Array(rowsPerBatch * (stride + 1)));
        candidates.forEach((candidate, i) => {
          if (!candidate.dropped) writeRow(candidate.strategy, batches[i], batched * (stride + 1), row, previous, bpp, scratch);
        });
        [previous, row] = [row, previous];
        filter = -1;
        filled = 0;
        done++;
        if (++batched === rowsPerBatch) await flush();
      }
    }
    if (candidates.some((candidate) => !candidate.dropped) && (done !== height || filter >= 0)) return null;
    await flush();
    await Promise.all(candidates.map((candidate) => candidate.finish()));
    if (options.signal?.aborted) return null;

    let best: Bytes[] = data;
    let size = stored;
    for (const candidate of candidates) {
      if (!candidate.dropped && candidate.size < size) {
        best = candidate.parts;
        size = candidate.size;
      }
    }
    options.onProgress?.(1);
    const head = concat([bytes.subarray(0, 8), ...kept]);
    return new Blob([new Uint8Array(head), new Uint8Array(writeU32be(size)), IDAT, ...best, new Uint8Array(writeU32be(crc32([IDAT, ...best]))), IEND], { type: "image/png" });
  } catch {
    return null;
  } finally {
    for (const candidate of candidates) candidate.drop();
    void source?.cancel().catch(() => undefined);
  }
}

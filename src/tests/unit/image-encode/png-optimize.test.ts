import { readFileSync } from "node:fs";
import { join } from "node:path";
import { crc32 as zlibCrc32, deflateSync } from "node:zlib";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { isMeaningfulSaving, suggest, compareSize } from "@/core/image-encode/compare";
import { optimizePng } from "@/core/image-encode/png-optimize";
import { walkPng } from "@/core/metadata/png";

const fixture = (path: string) => readFileSync(join(process.cwd(), "src/tests/fixtures", path));
const blobOf = (buffer: Uint8Array) => new Blob([Uint8Array.from(buffer)], { type: "image/png" });
const bytesOf = async (blob: Blob) => Buffer.from(await blob.arrayBuffer());
/** `skipRescale` keeps 16-bit samples at full precision. */
const read = (buffer: Buffer) => PNG.sync.read(buffer, { skipRescale: true } as never);

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(zlibCrc32(body), body.length + 4);
  return out;
}

const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
/** Hand-built PNG with every row filter in turn, so decoding does not depend on one encoder. */
function build({ width = 37, height = 23, colour = 6, depth = 8, interlace = 0, before = [] as Buffer[], after = [] as Buffer[] } = {}) {
  const stride = Math.ceil((width * CHANNELS[colour] * depth) / 8);
  const bpp = Math.max(1, (CHANNELS[colour] * depth) >> 3);
  const raw = Buffer.alloc(stride * height);
  let seed = 7;
  for (let i = 0; i < raw.length; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    raw[i] = i % stride < stride / 2 ? 200 : seed >>> 24;
    if (colour === 3 && depth === 8) raw[i] &= 3;
  }
  const rows: Buffer[] = [];
  for (let y = 0; y < height; y++) {
    const type = y % 5, row = Buffer.alloc(stride + 1);
    row[0] = type;
    for (let i = 0; i < stride; i++) {
      const x = raw[y * stride + i], a = i >= bpp ? raw[y * stride + i - bpp] : 0;
      const b = y ? raw[(y - 1) * stride + i] : 0, c = y && i >= bpp ? raw[(y - 1) * stride + i - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const predictor = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][type];
      row[i + 1] = (x - predictor) & 255;
    }
    rows.push(row);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([depth, colour, 0, 0, interlace], 8);
  const palette = colour === 3 ? [chunk("PLTE", Buffer.from(Array.from({ length: Math.min(256, 2 ** depth) * 3 }, (_, i) => (i * 53) & 255))), chunk("tRNS", Buffer.from([0, 128]))] : [];
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), ...before, ...palette,
    chunk("IDAT", deflateSync(Buffer.concat(rows), { level: 1 })), ...after, chunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("lossless PNG recompression", () => {
  it.each([
    ["grey", 0, 8], ["grey 1-bit", 0, 1], ["grey 16-bit", 0, 16], ["RGB", 2, 8], ["RGB 16-bit", 2, 16],
    ["palette", 3, 8], ["palette 2-bit", 3, 2], ["grey + alpha", 4, 8], ["RGBA", 6, 8], ["RGBA 16-bit", 6, 16],
  ])("keeps every %s sample exactly", async (_name, colour, depth) => {
    const source = build({ colour, depth });
    const output = await bytesOf((await optimizePng(blobOf(source)))!);
    const a = read(source), b = read(output);
    expect([b.width, b.height]).toEqual([a.width, a.height]);
    expect(Buffer.compare(Buffer.from(b.data.buffer), Buffer.from(a.data.buffer))).toBe(0);
    // Same colour type and bit depth: nothing was quantised or flattened.
    expect([...output.subarray(24, 26)]).toEqual([depth, colour]);
    expect(output.length).toBeLessThanOrEqual(source.length);
  });

  it("keeps the colour hidden under fully transparent pixels", async () => {
    const png = new PNG({ width: 16, height: 16 });
    for (let i = 0; i < png.data.length; i += 4) png.data.set([10, 200, 30, i % 8 ? 0 : 97], i);
    const source = PNG.sync.write(png);
    expect(read(await bytesOf((await optimizePng(blobOf(source)))!)).data).toEqual(read(source).data);
  });

  it.each(["ocr/phone-settings-2x/image.png", "ocr/receipt/image.png", "stitch/webpage-article/a.png", "stitch/table-rows/a.png"])("makes the screenshot %s meaningfully smaller", async (path) => {
    const source = fixture(path);
    const output = await bytesOf((await optimizePng(blobOf(source)))!);
    expect(output.length).toBeLessThan(source.length * 0.9);
    expect(read(output).data.equals(read(source).data)).toBe(true);
  });

  it("never returns a larger file, even when run on its own output", async () => {
    const first = (await optimizePng(blobOf(fixture("stitch/webpage-article/a.png"))))!;
    const second = (await optimizePng(first))!;
    expect(second.size).toBeLessThanOrEqual(first.size);
    const noise = new PNG({ width: 64, height: 64 });
    let seed = 3;
    for (let i = 0; i < noise.data.length; i++) noise.data[i] = (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) >>> 24;
    const source = PNG.sync.write(noise, { deflateLevel: 9 });
    expect((await optimizePng(blobOf(source)))!.size).toBeLessThanOrEqual(source.length);
  });

  it("carries colour and print size, and drops text, time, EXIF and private chunks", async () => {
    const upright = Buffer.from([0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    const source = build({
      before: [chunk("gAMA", Buffer.from([0, 0, 0xb1, 0x8f])), chunk("pHYs", Buffer.from([0, 0, 0x16, 0x25, 0, 0, 0x16, 0x25, 1])), chunk("iCCP", Buffer.from("profile\0\0data", "latin1")), chunk("tEXt", Buffer.from("Author\0Private Person", "latin1")), chunk("eXIf", upright), chunk("iDOT", Buffer.alloc(8))],
      after: [chunk("tIME", Buffer.from([7, 234, 12, 28, 1, 2, 3]))],
    });
    const output = await bytesOf((await optimizePng(blobOf(source)))!);
    expect(walkPng(output).chunks.map((c) => c.type)).toEqual(["IHDR", "gAMA", "pHYs", "iCCP", "IDAT", "IEND"]);
    expect(output.includes("Private Person")).toBe(false);
  });

  it("leaves files it cannot rewrite safely to the canvas path", async () => {
    const rotated = Buffer.from([0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0]);
    expect(await optimizePng(blobOf(build({ interlace: 1 })))).toBeNull();
    expect(await optimizePng(blobOf(build({ before: [chunk("eXIf", rotated)] })))).toBeNull();
    expect(await optimizePng(blobOf(build({ before: [chunk("acTL", Buffer.from([0, 0, 0, 1, 0, 0, 0, 0]))] })))).toBeNull();
    expect(await optimizePng(blobOf(fixture("metadata/jpeg/clean.jpg")))).toBeNull();
    const whole = build();
    expect(await optimizePng(blobOf(whole.subarray(0, whole.length - 30)))).toBeNull();
    // A header that promises more rows than the data holds.
    const short = build({ height: 23 });
    short.writeUInt32BE(24, 20);
    short.writeUInt32BE(zlibCrc32(short.subarray(12, 29)), 29);
    expect(await optimizePng(blobOf(short))).toBeNull();
  });

  it("stops when cancelled", async () => {
    expect(await optimizePng(blobOf(fixture("stitch/table-rows/a.png")), { signal: { aborted: true } })).toBeNull();
  });
});

describe("what counts as compression", () => {
  it("needs a real reduction, not a rounding error", () => {
    expect(isMeaningfulSaving(100_000, 70_000)).toBe(true);
    expect(isMeaningfulSaving(100_000, 99_000)).toBe(true);
    expect(isMeaningfulSaving(100_000, 99_500)).toBe(false);
    expect(isMeaningfulSaving(100_000, 100_000)).toBe(false);
    expect(isMeaningfulSaving(100_000, 164_000)).toBe(false);
    expect(isMeaningfulSaving(0, 0)).toBe(false);
  });
  it("offers another format when lossless PNG has nothing left to give", () => {
    expect(suggest({ format: "png", quality: 1, comparison: compareSize(100_000, 99_900) })?.apply?.format).toBe("webp");
    expect(suggest({ format: "png", quality: 1, comparison: compareSize(100_000, 70_000) })).toBeNull();
  });
});

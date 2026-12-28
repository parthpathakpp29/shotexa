import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { PNG } from "pngjs";
import { PDFDocument, PDFName, StandardFonts } from "pdf-lib";
import { pixelsInUnit, plannedSize, resizeBox, resizePlacement, type ResizeOptions } from "@/core/image-encode/advanced-resize";
import { searchTargetSize } from "@/core/image-encode/target-size";
import { withPrintDensity } from "@/core/image-encode/print-density";
import { inspectHeic } from "@/core/conversion/native-heic";
import { compressLocalDocument } from "@/core/pdf/compress-document";
import { loadLocalDocument, mergeLocalDocuments } from "@/core/pdf/local-documents";
import { photoPageLayout } from "@/core/pdf/image-document";
import { buildPayload, emptyPayload, parseQrCsv, webDestination } from "@/core/qr/payload";

const defaults: ResizeOptions = { width: 600, height: 400, unit: "px", dpi: 300, ratio: null, mode: "fit", format: "jpeg", quality: 0.9, minimum: 0, maximum: null, reduceDimensions: false, background: "#fff" };

describe("advanced resize planning", () => {
  it("states the exact output size before processing and keeps it when the unit changes", () => {
    const source = { width: 1440, height: 900 };
    const half = plannedSize(source, { ...defaults, width: 50, height: 50, unit: "%" });
    expect(half).toEqual({ width: 720, height: 450 });
    for (const unit of ["px", "in", "cm", "mm"] as const) {
      const size = plannedSize(source, { ...defaults, unit, width: pixelsInUnit(half.width, unit, 300), height: pixelsInUnit(half.height, unit, 300) });
      expect(Math.abs(size.width - half.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(size.height - half.height)).toBeLessThanOrEqual(1);
    }
  });

  it("converts print measures and applies a specified aspect ratio", () => {
    expect(resizeBox({ width: 400, height: 200 }, { ...defaults, width: 5.08, height: 2.54, unit: "cm" })).toEqual({ width: 600, height: 300 });
    expect(resizeBox({ width: 400, height: 200 }, { ...defaults, ratio: "source" })).toEqual({ width: 600, height: 300 });
    expect(resizeBox({ width: 400, height: 200 }, { ...defaults, ratio: 3 / 4 })).toEqual({ width: 600, height: 800 });
    expect(() => resizeBox({ width: 400, height: 200 }, { ...defaults, ratio: Infinity })).toThrow();
  });

  it("computes distinct fit, padded fill, crop and stretch placements", () => {
    const source = { width: 400, height: 200 };
    const box = { width: 200, height: 200 };
    expect(resizePlacement(source, box, "fit")).toMatchObject({ width: 200, height: 100, y: 0, canvas: { height: 100 } });
    expect(resizePlacement(source, box, "fill")).toMatchObject({ width: 200, height: 100, y: 50, canvas: box });
    expect(resizePlacement(source, box, "crop")).toMatchObject({ width: 400, x: -100, canvas: box });
    expect(resizePlacement(source, box, "stretch")).toMatchObject({ width: 200, height: 200, canvas: box });
    expect(() => resizeBox(source, { ...defaults, width: 32_000, height: 32_000 })).toThrow();
  });

  it("reports real range hits and an impossible minimum", async () => {
    const encode = async (quality: number) => Math.round(quality * 1000);
    expect(await searchTargetSize(780, 0.9, encode, { minimumBytes: 700 })).toMatchObject({ metTarget: true, bytes: 780 });
    expect(await searchTargetSize(1100, 0.9, encode, { minimumBytes: 1000 })).toMatchObject({ metTarget: false });
  });

  it("writes PNG print density with a valid checksum and preserves pixels", async () => {
    const original = new PNG({ width: 16, height: 23 });
    original.data.fill(95);
    const png = await withPrintDensity(new Blob([new Uint8Array(PNG.sync.write(original))], { type: "image/png" }), 300);
    const bytes = Buffer.from(await png.arrayBuffer());
    const density = bytes.indexOf("pHYs");
    expect(bytes.readUInt32BE(density + 4)).toBe(11811);
    expect(PNG.sync.read(bytes).data).toEqual(original.data);
  });
});

describe("local PDF document operations", () => {
  async function fixture(name: string, widths: number[]) {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const width of widths) doc.addPage([width, 400]).drawText("Synthetic searchable text", { x: 10, y: 350, size: 16, font });
    return new File([new Uint8Array(await doc.save({ useObjectStreams: false }))], name, { type: "application/pdf" });
  }

  it("keeps page order and text resources in structural compression", async () => {
    const file = await fixture("source.pdf", [300, 500]);
    const result = await compressLocalDocument(file, { mode: "structure", quality: 0.8, target: 100 }, undefined, () => {});
    expect(result.blob.size).toBeLessThanOrEqual(file.size);
    const output = await PDFDocument.load(await result.blob.arrayBuffer());
    expect(output.getPages().map(page => page.getWidth())).toEqual([300, 500]);
    expect(output.getPage(1).node.Resources()?.has(PDFName.of("Font"))).toBe(true);
  });

  it("merges individual pages in selection order", async () => {
    const first = await fixture("one.pdf", [300, 500]);
    const second = await fixture("two.pdf", [700]);
    const output = await mergeLocalDocuments([{ file: first, page: 2 }, { file: second, page: 1 }], new AbortController().signal, () => {});
    const doc = await PDFDocument.load(await output.arrayBuffer());
    expect(doc.getPages().map(page => page.getWidth())).toEqual([500, 700]);
  });

  it("rejects malformed documents, signed pages and a pre-cancelled job", async () => {
    await expect(loadLocalDocument(new Blob(["%PDF-1.7\ninvalid"]))).rejects.toThrow();
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.context.register(doc.context.obj({ Type: "Sig", ByteRange: [0, 1, 2, 3] }));
    const file = new File([new Uint8Array(await doc.save())], "signed.pdf");
    await expect(loadLocalDocument(file)).rejects.toThrow(/signature/i);
    await expect(loadLocalDocument(file, AbortSignal.abort())).rejects.toThrow();
  });

  it("places images on exact paper dimensions and refuses impossible margins", () => {
    const options = { paper: "a3", orientation: "landscape", margin: 10, fit: "fit", width: 210, height: 297, quality: 0.9, grayscale: false, searchable: false } as const;
    expect(photoPageLayout(800, 1200, options).paper).toEqual({ w: 1190.55, h: 841.89 });
    expect(() => photoPageLayout(800, 1200, { ...options, margin: 400 })).toThrow();
  });
});

describe("QR data and HEIC preflight", () => {
  it("validates destinations, escapes structured fields and never treats payment schemes as web links", () => {
    expect(buildPayload("url", { ...emptyPayload, primary: "https://example.com" })).toBe("https://example.com/");
    expect(webDestination("javascript:alert(1)")).toBeNull();
    expect(webDestination("https://example.com@wrong.example")).toBeNull();
    expect(buildPayload("wifi", { ...emptyPayload, primary: "A;B", secondary: "x:y" })).toBe("WIFI:T:WPA;S:A\\;B;P:x\\:y;;");
    expect(buildPayload("contact", { ...emptyPayload, primary: "Ada\nInjected" })).toContain("FN:Ada\\nInjected");
    const upi = buildPayload("upi", { ...emptyPayload, primary: "test@bank", secondary: "Test Payee", message: "12.50" });
    expect(upi).toBe("upi://pay?pa=test%40bank&pn=Test%20Payee&cu=INR&am=12.50");
    expect(webDestination(upi)).toBeNull();
  });

  it("reads quoted CSV fields and rejects extra fields, broken quotes and excess rows", () => {
    expect(parseQrCsv('name,payload\r\n"test,test","Quoted ""note""\nNext line"')).toEqual([{ name: "test,test", payload: 'Quoted "note"\nNext line' }]);
    expect(() => parseQrCsv('name,payload\n"a,b')).toThrow(/unclosed quote/i);
    expect(() => parseQrCsv("name,payload\na,b,c")).toThrow();
    expect(() => parseQrCsv("name,payload\n" + "a,b\n".repeat(61))).toThrow();
  });

  it("accepts a representative 8-bit HEIC header and rejects malformed or sequence inputs", async () => {
    const bytes = await readFile("src/tests/fixtures/conversion/basic-8bit-srgb.heic");
    const input = Uint8Array.from(bytes).buffer;
    expect(() => inspectHeic(input)).not.toThrow();
    expect(() => inspectHeic(new ArrayBuffer(19))).toThrow();
    const sequence = Uint8Array.from(bytes);
    sequence.set([104, 101, 118, 99], 8);
    expect(() => inspectHeic(sequence.buffer)).toThrow(/sequence/i);
  });
});

import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { PNG } from "pngjs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { unzipSync } from "fflate";
import jpeg from "jpeg-js";

const paths = ["/image-resizer", "/jpg-to-pdf", "/merge-pdf", "/compress-pdf", "/qr-code-generator", "/qr-code-scanner", "/heic-to-jpg"];
test.use({ actionTimeout: 10_000, navigationTimeout: 25_000 });
const standardFontDataUrl = resolve("node_modules/pdfjs-dist/standard_fonts") + sep;

function image(name = "synthetic.png", width = 480, height = 320) {
  const png = new PNG({ width, height });
  let random = 12;
  for (let i = 0; i < png.data.length; i += 4) {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0;
    png.data[i] = random >> 24;
    png.data[i + 1] = random >> 16;
    png.data[i + 2] = random >> 8;
    png.data[i + 3] = i % 64 === 0 ? 0 : 255;
  }
  return { name, mimeType: "image/png", buffer: PNG.sync.write(png) };
}

async function file(page: Page, button: Locator) {
  const download = page.waitForEvent("download", { timeout: 20_000 });
  await button.click();
  const result = await download;
  const path = await result.path();
  return { bytes: await readFile(path), name: result.suggestedFilename() };
}

async function pdf(name: string, widths: number[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const width of widths) doc.addPage([width, 400]).drawText("SHOTEXA LOCAL TEXT", { x: 32, y: 335, size: 24, font });
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save({ useObjectStreams: false })) };
}

test("resize reports encoded target and downloads a valid transparent batch", async ({ page, baseURL }) => {
  const badRequests: string[] = [];
  page.on("request", request => {
    if (!["GET", "HEAD"].includes(request.method()) || new URL(request.url()).origin !== new URL(baseURL!).origin) badRequests.push(request.url());
  });
  await page.goto("/image-resizer");
  await page.getByLabel("Choose images", { exact: true }).setInputFiles([image(), image("second.png")]);
  await page.getByLabel("Unit", { exact: true }).selectOption("px");
  await page.getByLabel("Width", { exact: true }).fill("90");
  await page.getByLabel("Height", { exact: true }).fill("90");
  await page.getByLabel("Fit mode").selectOption("fill");
  await page.getByLabel("Format", { exact: true }).selectOption("png");
  await page.getByRole("button", { name: "Resize images" }).click();
  await expect(page.getByText(/90 × 90 px.*Ready/)).toHaveCount(2);
  const zip = await file(page, page.getByRole("button", { name: "Download ZIP" }));
  const items = unzipSync(zip.bytes);
  expect(Object.keys(items).sort()).toEqual(["second-resized.png", "synthetic-resized.png"]);
  for (const item of Object.values(items)) {
    const output = PNG.sync.read(Buffer.from(item));
    expect([output.width, output.height]).toEqual([90, 90]);
    expect(output.data[3]).toBe(0);
  }
  expect(badRequests).toEqual([]);
});

test("a measured byte ceiling succeeds or reports a real miss", async ({ page }) => {
  await page.goto("/image-resizer");
  await page.getByLabel("Choose images", { exact: true }).setInputFiles(image());
  await page.getByText("File-size requirements", { exact: true }).click();
  await page.getByRole("button", { name: "20 KB", exact: true }).click();
  await page.getByLabel("Allow smaller dimensions").check();
  await page.getByRole("button", { name: "Resize images" }).click();
  const status = page.getByText(/Within size requirements|Outside requested size range/);
  await expect(status).toBeVisible();
  const output = await file(page, page.getByRole("button", { name: "Download", exact: true }));
  expect(output.bytes.length <= 20_000).toBe((await status.innerText()).includes("Within size requirements"));
  expect((await status.innerText()).includes(output.bytes.length.toLocaleString("en-US"))).toBe(true);
});

test("image to PDF exports exact paper and transfers output into compression", async ({ page }) => {
  await page.goto("/jpg-to-pdf");
  await page.getByLabel("Add images", { exact: true }).setInputFiles([image(), image("two.png")]);
  await expect(page.getByRole("list", { name: "Page order" }).getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Move page 2 earlier" }).click();
  await page.getByLabel("Paper", { exact: true }).selectOption("a3");
  await page.getByLabel("Orientation", { exact: true }).selectOption("landscape");
  await page.getByRole("button", { name: "Create PDF", exact: true }).click();
  await expect(page.getByRole("heading", { name: "PDF ready" })).toBeVisible({ timeout: 25_000 });
  const exported = await file(page, page.getByRole("button", { name: "Download PDF" }));
  const output = await PDFDocument.load(exported.bytes);
  expect(output.getPageCount()).toBe(2);
  expect(output.getPage(0).getSize()).toEqual({ width: 1190.55, height: 841.89 });
  await page.getByRole("button", { name: "Open in Compress PDF" }).click();
  await expect(page).toHaveURL(/compress-pdf/);
  await expect(page.getByRole("list", { name: "Selected files" })).toContainText("images.pdf");
});

test("optional OCR puts recognized photo text in the downloadable PDF", async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin || !["GET", "HEAD"].includes(request.method())) external.push(request.url());
  });
  await page.goto("/jpg-to-pdf");
  const raster = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 300;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1000, 300);
    ctx.fillStyle = "black";
    ctx.font = "bold 65px Arial";
    ctx.fillText("SHOTEXA TEST FORM", 50, 160);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("Add images", { exact: true }).setInputFiles({ name: "test-form.png", mimeType: "image/png", buffer: Buffer.from(raster, "base64") });
  await expect(page.getByRole("list", { name: "Page order" }).getByRole("listitem")).toHaveCount(1);
  await page.getByLabel("Paper", { exact: true }).selectOption("original");
  await page.getByLabel("Searchable text (English OCR)", { exact: true }).check();
  await page.getByRole("button", { name: "Create PDF", exact: true }).click();
  await expect(page.getByText(/English OCR text layer included/)).toBeVisible({ timeout: 50_000 });
  const output = await file(page, page.getByRole("button", { name: "Download PDF" }));
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const viewer = await pdfjs.getDocument({ data: new Uint8Array(output.bytes), useWorkerFetch: false, isEvalSupported: false, standardFontDataUrl }).promise;
  try {
    const content = await (await viewer.getPage(1)).getTextContent();
    expect(content.items.flatMap(item => "str" in item ? [item.str] : []).join(" ").replace(/\s+/g, " ")).toContain("SHOTEXA TEST FORM");
  } finally { await viewer.destroy(); }
  expect(external).toEqual([]);
});

test("merge and compress selected PDF pages while preserving text resources", async ({ page }) => {
  await page.goto("/merge-pdf");
  await page.getByLabel("Add PDFs", { exact: true }).setInputFiles([await pdf("one.pdf", [300, 440]), await pdf("two.pdf", [580])]);
  await expect(page.getByRole("list", { name: "Page order" }).getByRole("listitem")).toHaveCount(3);
  await page.getByRole("button", { name: "Remove page 1", exact: true }).click();
  await page.getByRole("button", { name: "Move page 2 earlier" }).click();
  await page.getByRole("button", { name: "Merge PDFs", exact: true }).click();
  await expect(page.getByRole("heading", { name: "PDF ready" })).toBeVisible();
  await page.getByRole("button", { name: "Open in Compress PDF" }).click();
  await expect(page.getByRole("list", { name: "Selected files" })).toContainText("merged.pdf");
  await page.getByRole("button", { name: "100 KB", exact: true }).click();
  await page.getByRole("button", { name: "Compress PDFs", exact: true }).click();
  await expect(page.getByText("Within target size")).toBeVisible();
  const output = await file(page, page.getByRole("button", { name: "Download", exact: true }));
  const doc = await PDFDocument.load(output.bytes);
  expect(doc.getPages().map(p => p.getWidth())).toEqual([580, 440]);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const viewer = await pdfjs.getDocument({ data: new Uint8Array(output.bytes), useWorkerFetch: false, isEvalSupported: false, standardFontDataUrl }).promise;
  try {
    for (let index = 1; index <= viewer.numPages; index++) {
      const content = await (await viewer.getPage(index)).getTextContent();
      expect(content.items.flatMap(item => "str" in item ? [item.str] : []).join(" ")).toContain("SHOTEXA LOCAL TEXT");
    }
  } finally { await viewer.destroy(); }
});

test("QR round-trips through two readers and bulk exports actual files", async ({ page }) => {
  await page.goto("/qr-code-generator");
  await page.getByLabel("Website URL", { exact: true }).fill("https://example.com/test");
  await expect(page.getByText(/Scan check passed/)).toBeVisible({ timeout: 15_000 });
  const png = await file(page, page.getByRole("button", { name: "PNG", exact: true }));
  const decoded = PNG.sync.read(png.bytes);
  const { decodeQR } = await import("qr/decode.js");
  expect(decodeQR({ width: decoded.width, height: decoded.height, data: new Uint8Array(decoded.data) })).toBe("https://example.com/test");
  const svg = await file(page, page.getByRole("button", { name: "SVG", exact: true }));
  expect(svg.bytes.toString()).toMatch(/^<svg /);
  const print = await file(page, page.getByRole("button", { name: "Print PDF", exact: true }));
  expect((await PDFDocument.load(print.bytes)).getPageCount()).toBe(1);
  await page.getByLabel("Choose CSV", { exact: true }).setInputFiles({ name: "batch.csv", mimeType: "text/csv", buffer: Buffer.from("name,payload\nfirst,https://example.com/a\nsecond,Hello from Shotexa\n") });
  await page.getByRole("button", { name: "Generate batch", exact: true }).click();
  await expect(page.getByText("2 codes passed the scan check.")).toBeVisible();
  const zip = await file(page, page.getByRole("button", { name: "Download ZIP", exact: true }));
  expect(Object.keys(unzipSync(zip.bytes)).sort()).toEqual(["first.png", "first.svg", "second.png", "second.svg"]);
  await page.goto("/qr-code-scanner");
  await page.getByLabel("Choose an image", { exact: true }).setInputFiles({ name: "generated.png", mimeType: "image/png", buffer: png.bytes });
  await expect(page.locator("pre")).toHaveText("https://example.com/test");
  await expect(page.getByText("Destination host")).toContainText("example.com");
  await expect(page).toHaveURL(/qr-code-scanner/);
});

test("embedded JPEG recompression saves bytes without rasterizing the page", async ({ page }) => {
  const doc = await PDFDocument.create();
  const pixels = PNG.sync.read(image().buffer);
  const encoded = jpeg.encode({ data: pixels.data, width: pixels.width, height: pixels.height }, 100);
  const embedded = await doc.embedJpg(new Uint8Array(encoded.data));
  const sourcePage = doc.addPage([500, 430]);
  sourcePage.drawImage(embedded, { x: 0, y: 0, width: 480, height: 320 });
  sourcePage.drawText("LOCAL LAYER", { x: 20, y: 380 });
  const buffer = Buffer.from(await doc.save({ useObjectStreams: false }));
  await page.goto("/compress-pdf");
  await page.getByLabel("Choose PDF files", { exact: true }).setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer });
  await page.getByLabel("Compression mode").selectOption("images");
  await page.getByLabel("JPEG quality ceiling (%)").fill("55");
  await page.getByRole("button", { name: "Compress PDFs", exact: true }).click();
  await expect(page.getByText(/1 JPEG streams recompressed/)).toBeVisible();
  const output = await file(page, page.getByRole("button", { name: "Download", exact: true }));
  expect(output.bytes.length).toBeLessThan(buffer.length * 0.8);
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const viewer = await pdfjs.getDocument({ data: new Uint8Array(output.bytes), useWorkerFetch: false, isEvalSupported: false, standardFontDataUrl }).promise;
  try {
    const content = await (await viewer.getPage(1)).getTextContent();
    expect(content.items.flatMap(item => "str" in item ? [item.str] : []).join(" ")).toContain("LOCAL LAYER");
  } finally { await viewer.destroy(); }
});

test("camera permission is requested only by an explicit action", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async () => {
      document.body.dataset.cameraRequested = "yes";
      throw new DOMException("Denied for synthetic test", "NotAllowedError");
    } } });
  });
  await page.goto("/qr-code-scanner");
  await expect(page.locator("body")).not.toHaveAttribute("data-camera-requested", "yes");
  await page.getByRole("button", { name: "Start camera" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Camera permission was denied" })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-camera-requested", "yes");
});

test("reports malformed files and cancels before the resize engine loads", async ({ page }) => {
  await page.goto("/heic-to-jpg");
  await page.getByLabel("Choose HEIC files", { exact: true }).setInputFiles({ name: "fake.heic", mimeType: "image/heic", buffer: Buffer.from("this is not a HEIC photo") });
  await page.getByRole("button", { name: "Convert images" }).click();
  await expect(page.getByText("This is not a HEIC or HEIF image.")).toBeVisible();

  await page.goto("/image-resizer", { waitUntil: "networkidle" });
  let release = () => {};
  const waitForCancel = new Promise<void>(resolve => { release = resolve; });
  // Exercise cancellation during lazy loading without a race against fast encoders.
  await page.route("**/_next/static/chunks/*.js", async route => {
    await waitForCancel;
    await route.continue();
  });
  try {
    await page.getByLabel("Choose images", { exact: true }).setInputFiles(image("cancel.png", 900, 900));
    await page.getByRole("button", { name: "Resize images" }).click();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
  } finally { release(); }
  await expect(page.getByText("Cancelled.", { exact: true })).toHaveCount(1);
  await expect(page.getByRole("button", { name: "Download", exact: true })).toHaveCount(0);
});

test("uses native HEIC decoding or gives a clear compatibility error", async ({ page }) => {
  await page.goto("/heic-to-jpg");
  await page.getByLabel("Choose HEIC files", { exact: true }).setInputFiles("src/tests/fixtures/conversion/basic-8bit-srgb.heic");
  await page.getByLabel("Format", { exact: true }).selectOption("png");
  await page.getByRole("button", { name: "Convert images" }).click();
  const unsupported = page.getByText(/browser could not decode this HEIC file/i);
  const download = page.getByRole("button", { name: "Download", exact: true });
  await expect(unsupported.or(download)).toBeVisible();
  if (await download.isVisible()) {
    const output = await file(page, download);
    const decoded = PNG.sync.read(output.bytes);
    expect([decoded.width, decoded.height]).toEqual([1600, 1200]);
  }
});

test("server-rendered utility metadata and viewport layouts", async ({ page, request }, testInfo) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of paths) {
    const response = await request.get(path + "?utm_source=synthetic");
    expect(response.ok()).toBe(true);
    const raw = await response.text();
    expect(raw).toContain("<link rel=\"canonical\" href=\"https://shotexa.com" + path + "\"");
    expect(raw).toContain('\"@type\":\"BreadcrumbList\"');
    expect(raw).toContain("How it works");
    expect(sitemap).toContain("https://shotexa.com" + path);
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 940 });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (process.env.V3_SCREENSHOTS === "1") await page.screenshot({ path: testInfo.outputPath(path.slice(1) + "-" + width + ".png") });
    }
  }
});

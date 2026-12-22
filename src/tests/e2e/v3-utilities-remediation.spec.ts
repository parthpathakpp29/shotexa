import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PNG } from "pngjs";
import { PDFDocument, rgb } from "pdf-lib";
import encode from "qr";
import { sitemapPaths } from "@/config/routes";

test.use({ actionTimeout: 10_000, navigationTimeout: 25_000 });

const INVALID = [
  ["0", /greater than zero/], ["-5", /greater than zero/], ["0.0005", /at least 1 byte/], ["0.0009999", /at least 1 byte/],
  ["abc", /as a number/], ["NaN", /as a number/], ["Infinity", /as a number/], ["1e999", /too large/],
] as const;

function png(name: string, width = 240, height = 160) {
  const image = new PNG({ width, height });
  let random = 7;
  for (let i = 0; i < image.data.length; i += 4) {
    random = (Math.imul(1664525, random) + 1013904223) >>> 0;
    image.data.set([random >> 24, random >> 16, random >> 8, 255], i);
  }
  return { name, mimeType: "image/png", buffer: PNG.sync.write(image) };
}

async function pdf(name: string, widths: number[]) {
  const doc = await PDFDocument.create();
  for (const width of widths) doc.addPage([width, 400]).drawRectangle({ x: 20, y: 20, width: 60, height: 60, color: rgb(0.2, 0.4, 0.8) });
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save({ useObjectStreams: false })) };
}

async function download(page: Page, button: Locator) {
  const pending = page.waitForEvent("download", { timeout: 20_000 });
  await button.click();
  return readFile(await (await pending).path());
}

async function expectRejected(page: Page, field: Locator, action: Locator) {
  for (const [entry, message] of INVALID) {
    await field.fill(entry);
    await action.click();
    await expect(page.getByRole("alert").filter({ hasText: message }), entry).toBeVisible();
    await expect(field, entry).toHaveValue(entry);
    await expect(field, entry).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("button", { name: "Download", exact: true })).toHaveCount(0);
  }
  await page.getByLabel(/size unit/i).selectOption("MB");
  await field.fill("0.0000005");
  await action.click();
  await expect(page.getByRole("alert").filter({ hasText: /at least 1 byte \(0\.000001 MB\)/ })).toBeVisible();
  await page.getByLabel(/size unit/i).selectOption("KB");
}

test("Image Resizer rejects unusable maximums and checks real output bytes", async ({ page }) => {
  await page.goto("/image-resizer");
  await page.getByLabel("Choose images", { exact: true }).setInputFiles(png("photo.png"));
  await page.getByText("File-size requirements", { exact: true }).click();
  const maximum = page.getByLabel("Maximum", { exact: true });
  const resize = page.getByRole("button", { name: "Resize images" });
  await expectRejected(page, maximum, resize);

  // The error text must not stretch the field beside it.
  await maximum.fill("0");
  await resize.click();
  await expect(maximum).toHaveAttribute("aria-invalid", "true");
  expect((await page.getByLabel("Minimum", { exact: true }).boundingBox())!.height).toBeLessThan(60);

  await maximum.fill("");
  await resize.click();
  await expect(page.getByText(/bytes · Ready/)).toBeVisible();
  await expect(page.getByText("File-size requirements", { exact: true })).toBeVisible();
  await expect(maximum).toBeVisible();

  // One byte is a valid request that no encoder can meet, so the miss has to be visible.
  await maximum.fill("0.001");
  await resize.click();
  await expect(page.getByText(/Outside requested size range/)).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "1 outside the requested size range" })).toBeVisible();
  await expect(page.getByText(/Within size requirements/)).toHaveCount(0);
  expect((await download(page, page.getByRole("button", { name: "Download", exact: true }))).length).toBeGreaterThan(1);

  await maximum.fill("6.5");
  await page.getByLabel("Allow smaller dimensions").check();
  await page.getByLabel("File-size unit").selectOption("MB");
  await expect(maximum).toHaveValue("0.0065");
  await resize.click();
  const met = page.getByText(/Within size requirements/);
  await expect(met).toBeVisible();
  const output = await download(page, page.getByRole("button", { name: "Download", exact: true }));
  expect(output.length).toBeLessThanOrEqual(6500);
  await expect(met).toContainText(`${output.length.toLocaleString("en-US")} bytes`);
});

test("Compress PDF rejects unusable maximums, reports misses and counts pages", async ({ page }) => {
  const single = await pdf("single.pdf", [300]);
  await page.goto("/compress-pdf");
  await page.getByLabel("Choose PDF files", { exact: true }).setInputFiles([single, await pdf("double.pdf", [300, 420])]);
  const maximum = page.getByLabel("Maximum size", { exact: true });
  const compress = page.getByRole("button", { name: "Compress PDFs", exact: true });
  await expectRejected(page, maximum, compress);

  await maximum.fill("");
  await compress.click();
  await expect(page.getByText(/bytes · 1 page · /)).toBeVisible();
  await expect(page.getByText(/bytes · 2 pages · /)).toBeVisible();
  await expect(page.getByText(/target size/i)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "2 of 2 PDFs ready to download." })).toBeVisible();

  await maximum.fill("0.001");
  await compress.click();
  await expect(page.getByText(/^Above target/)).toHaveCount(2);
  await expect(page.getByText("Within target size")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "2 above the target size" })).toBeVisible();

  await maximum.fill("1.5");
  await compress.click();
  await expect(page.getByText("Within target size")).toHaveCount(2);
  const output = await download(page, page.getByRole("button", { name: "Download", exact: true }).first());
  expect(output.length).toBeLessThanOrEqual(1500);
  expect((await PDFDocument.load(output)).getPageCount()).toBe(1);
});

for (const tool of [
  { route: "/jpg-to-pdf", picker: "Add images", build: "Create PDF", reason: "Choose a JPEG, PNG or WebP image.", ext: "png", type: "image/png" },
  { route: "/merge-pdf", picker: "Add PDFs", build: "Merge PDFs", reason: "This file does not have a valid PDF header.", ext: "pdf", type: "application/pdf" },
]) {
  const good = (name: string, size: number) => tool.ext === "png" ? png(`${name}.png`, size, 160) : pdf(`${name}.pdf`, [size]);

  test(`${tool.route} refuses a mixed batch, names the file and recovers`, async ({ page }) => {
    const seen: string[] = [];
    page.on("request", request => seen.push(request.url() + (request.postData() ?? "")));
    page.on("console", message => seen.push(message.text()));
    const bad = { name: `private-marker.${tool.ext}`, mimeType: tool.type, buffer: Buffer.from("not a supported file at all") };
    const pages = page.getByRole("list", { name: "Page order" }).getByRole("listitem");
    const alert = page.getByRole("alert").filter({ hasText: "private-marker" });
    await page.goto(tool.route);
    const picker = page.getByLabel(tool.picker, { exact: true });

    await picker.setInputFiles(bad);
    await expect(alert).toHaveText(`Could not add “${bad.name}”. ${tool.reason} No new files were added.`);
    await expect(pages).toHaveCount(0);

    await picker.setInputFiles([await good("first", 200), await good("second", 260)]);
    await expect(pages).toHaveCount(2);
    await expect(alert).toHaveCount(0);
    await page.getByRole("button", { name: "Move page 2 earlier" }).click();
    await expect(pages.first()).toContainText("second");
    if (tool.ext === "png") {
      await page.getByRole("button", { name: "Rotate second.png" }).click();
      await expect(page.getByRole("button", { name: "Rotate second.png" })).toBeEnabled();
    }
    const build = page.getByRole("button", { name: tool.build, exact: true });
    await build.click();
    await expect(page.getByRole("heading", { name: "PDF ready" })).toBeVisible({ timeout: 25_000 });

    await picker.setInputFiles([await good("third", 320), bad]);
    await expect(alert).toHaveText(`Could not add “${bad.name}” (file 2 of 2). ${tool.reason} No new files were added. Your existing pages are unchanged.`);
    await expect(pages).toHaveCount(2);
    await expect(pages.first()).toContainText("second");
    await expect(page.getByRole("heading", { name: "PDF ready" })).toBeVisible();

    await picker.setInputFiles(await good("third", 320));
    await expect(pages).toHaveCount(3);
    await expect(alert).toHaveCount(0);
    if (tool.ext === "png") await page.getByLabel("Paper", { exact: true }).selectOption("original");
    if (tool.ext === "png") await page.getByLabel("Margin (mm)", { exact: true }).fill("0");
    await build.click();
    await expect(page.getByRole("status").filter({ hasText: "PDF ready to download · 3 pages." })).toBeVisible({ timeout: 25_000 });
    const output = await PDFDocument.load(await download(page, page.getByRole("button", { name: "Download PDF" })));
    const shapes = output.getPages().map(item => [item.getWidth(), item.getHeight()]);
    // The images convert at 0.75 pt per pixel, and the rotated second image comes first as 160 × 260.
    expect(shapes).toEqual(tool.ext === "png" ? [[120, 195], [150, 120], [240, 120]] : [[260, 400], [200, 400], [320, 400]]);
    expect(seen.filter(entry => /private-marker/.test(entry))).toEqual([]);
    expect(page.url()).not.toContain("private-marker");
  });

  test(`${tool.route} cancels an addition without changing existing pages`, async ({ page }) => {
    await page.goto(tool.route);
    const pages = page.getByRole("list", { name: "Page order" }).getByRole("listitem");
    const picker = page.getByLabel(tool.picker, { exact: true });
    await picker.setInputFiles(await good("first", 200));
    await expect(pages).toHaveCount(1);
    await page.evaluate(() => {
      const hold = new Promise<void>(resolve => { Object.assign(window, { releaseHold: resolve }); });
      const decode = window.createImageBitmap.bind(window) as (source: Blob, options?: ImageBitmapOptions) => Promise<ImageBitmap>;
      Object.assign(window, { createImageBitmap: async (source: Blob, options?: ImageBitmapOptions) => { await hold; return decode(source, options); } });
      const read = Blob.prototype.arrayBuffer;
      Blob.prototype.arrayBuffer = async function () { await hold; return read.call(this); };
    });
    await picker.setInputFiles(await good("second", 260));
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await page.evaluate(() => (window as unknown as { releaseHold(): void }).releaseHold());
    await expect(page.getByText("Cancelled.", { exact: true })).toHaveCount(1);
    await expect(pages).toHaveCount(1);
    await expect(page.getByRole("alert").filter({ hasText: "Could not add" })).toHaveCount(0);
    await picker.setInputFiles(await good("second", 260));
    await expect(pages).toHaveCount(2);
  });
}

test("layout settings are not blamed on a new image", async ({ page }) => {
  await page.goto("/jpg-to-pdf");
  const pages = page.getByRole("list", { name: "Page order" }).getByRole("listitem");
  const picker = page.getByLabel("Add images", { exact: true });
  const margin = page.getByLabel("Margin (mm)", { exact: true });
  // A listed page proves the form is hydrated, so the typed margin cannot be reset underneath the test.
  await picker.setInputFiles(png("kept.png"));
  await expect(pages).toHaveCount(1);
  await margin.fill("400");
  await expect(margin).toHaveValue("400");
  await picker.setInputFiles(png("fine.png"));
  const alert = page.getByRole("alert").filter({ hasText: "Check the paper dimensions" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Your existing pages are unchanged.");
  await expect(alert).not.toContainText("fine.png");
  await margin.fill("10");
  await expect(alert).toHaveCount(0);
  await picker.setInputFiles(png("fine.png"));
  await expect(pages).toHaveCount(2);
});

test("HEIC support is explained beside the picker before conversion on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/heic-to-jpg");
  const hint = page.getByText(/Requires native HEIC image decoding/);
  await expect(hint).toHaveCount(1);
  await expect(hint).toBeVisible();
  const [picker, note, convert] = await Promise.all([
    page.getByRole("button", { name: "Choose HEIC files" }).boundingBox(), hint.boundingBox(), page.getByRole("button", { name: "Convert images" }).boundingBox(),
  ]);
  expect(note!.y).toBeGreaterThan(picker!.y);
  expect(note!.y + note!.height).toBeLessThan(convert!.y);
  expect(note!.y - (picker!.y + picker!.height)).toBeLessThan(90);
});

test("a finished job is visible near the action, announced and keeps focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/image-resizer");
  await page.getByLabel("Choose images", { exact: true }).setInputFiles(png("photo.png"));
  const resize = page.getByRole("button", { name: "Resize images" });
  await resize.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "1 of 1 image ready to download." })).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.closest("#image-results"))).toBeNull();
  const cue = page.getByRole("link", { name: "View results" });
  await expect(cue).toBeVisible();
  expect((await cue.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await cue.press("Enter");
  await expect(page.getByRole("heading", { name: "Images and results" })).toBeInViewport();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(cue).toBeHidden();
});

/** A 12-megapixel sheet with a small code, like a phone photo taken from too far away. */
function distantCode(payload: string) {
  const image = new PNG({ width: 4096, height: 3072 });
  image.data.fill(255);
  const modules = encode(payload, "raw", { ecc: "medium", border: 4 });
  const pixels = 4;
  modules.forEach((row, y) => row.forEach((dark, x) => {
    if (!dark) return;
    for (let dy = 0; dy < pixels; dy++) for (let dx = 0; dx < pixels; dx++) image.data.fill(0, ((1500 + y * pixels + dy) * image.width + 2000 + x * pixels + dx) * 4, ((1500 + y * pixels + dy) * image.width + 2000 + x * pixels + dx) * 4 + 3);
  }));
  return { name: "distant.png", mimeType: "image/png", buffer: PNG.sync.write(image) };
}

test("QR Code Scanner reads a small code in a large photo on its sharper second pass", async ({ page }) => {
  const payload = "https://example.com/shotexa-distant-code";
  await page.goto("/qr-code-scanner");
  await page.getByLabel("Choose an image", { exact: true }).setInputFiles(distantCode(payload));
  await expect(page.getByRole("region", { name: "Decoded QR result" }).getByText(payload, { exact: true })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: /drawImage|detached|No readable/ })).toHaveCount(0);
});

test("QR Code Scanner explains a large photo without a code", async ({ page }) => {
  await page.goto("/qr-code-scanner");
  await page.getByLabel("Choose an image", { exact: true }).setInputFiles(png("no-code.png", 1500, 900));
  await expect(page.getByRole("alert").filter({ hasText: "No readable QR code found." })).toBeVisible();
});

test("public and restricted routes match the V3 release policy", async ({ request }) => {
  const heic = await request.get("/heic-to-jpg");
  expect(heic.status()).toBe(200);
  expect(await heic.text()).toContain('<link rel="canonical" href="https://shotexa.com/heic-to-jpg"');
  const sitemap = sitemapPaths();
  for (const route of ["/heic-to-png", "/share", "/share/manage"]) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(404);
    expect(await response.text(), route).toContain("noindex");
    expect(sitemap).not.toContain(route);
  }
});

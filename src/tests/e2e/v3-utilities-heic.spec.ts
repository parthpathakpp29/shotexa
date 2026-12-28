import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { buildHeic, DISPLAY_P3, IPHONE_24MP, type HeicLayout } from "../helpers/heic-builder";

/**
 * These browsers cannot decode HEIC, so the photo's Blob URL is replaced with a decoded test image in the
 * same colour space. Everything after decoding is the real product path. Real decoding is a device check.
 */
test.use({ actionTimeout: 15_000, navigationTimeout: 25_000 });
const PATCHES = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, .5, 0], [.8, .6, .5], [.5, .5, .5], [.2, .4, .6], [0, .8, .8]];
const PRIVATE = "Exif PRIVATE-LOCATION 51.4779N";

async function stubDecoder(page: Page, options: { width?: number; height?: number; p3?: boolean; blockP3?: boolean } = {}) {
  await page.addInitScript(({ patches, width = 256, height = 64, p3 = true, blockP3 = false }) => {
    const createUrl = URL.createObjectURL.bind(URL);
    const getContext = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, kind: string, settings?: object) => CanvasRenderingContext2D;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = getContext.call(canvas, "2d", p3 ? { colorSpace: "display-p3" } : undefined);
    patches.forEach((color, index) => {
      ctx.fillStyle = p3 ? `color(display-p3 ${color.join(" ")})` : `rgb(${color.map(value => Math.round(value * 255)).join(" ")})`;
      ctx.fillRect(index * width / 8, 0, width / 8, height);
    });
    const binary = atob(canvas.toDataURL("image/png").split(",")[1]);
    const decoded = new Blob([Uint8Array.from(binary, letter => letter.charCodeAt(0))], { type: "image/png" });
    canvas.width = canvas.height = 0;
    URL.createObjectURL = value => createUrl(value instanceof Blob && value.type === "image/heic" ? decoded : value);
    if (!blockP3) return;
    for (const type of [HTMLCanvasElement, globalThis.OffscreenCanvas].filter(Boolean)) {
      const original = type.prototype.getContext as (this: unknown, kind: string, settings?: { colorSpace?: string }) => unknown;
      Object.assign(type.prototype, { getContext(this: unknown, kind: string, settings?: { colorSpace?: string }) { return original.call(this, kind, { ...settings, colorSpace: "srgb" }); } });
    }
  }, { patches: PATCHES, ...options });
}

async function convert(page: Page, layout: HeicLayout, format?: string) {
  await page.getByLabel("Choose HEIC files", { exact: true }).setInputFiles({ name: "photo.heic", mimeType: "image/heic", buffer: Buffer.from(buildHeic({ exif: PRIVATE, ...layout })) });
  if (format) await page.getByLabel("Format", { exact: true }).selectOption(format);
  await page.getByRole("button", { name: "Convert images" }).click();
}

async function save(page: Page) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download", exact: true }).click()]);
  return readFile(await download.path());
}

/** Centre colour of each patch, read back through the browser's own colour management. */
const readPatches = (page: Page, bytes: Buffer, colorSpace: "srgb" | "display-p3") => page.evaluate(async ({ data, colorSpace }) => {
  const image = new Image();
  image.src = `data:;base64,${data}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d", { colorSpace, willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  return Array.from({ length: 8 }, (_, index) => [...ctx.getImageData((index + .5) * canvas.width / 8, canvas.height / 2, 1, 1).data.slice(0, 3)]);
}, { data: bytes.toString("base64"), colorSpace });

const photo: HeicLayout = { width: 3024, height: 4032, color: DISPLAY_P3, tiles: 48 };
const converted = "colours converted to sRGB";

for (const [format, marker] of [["jpeg", "ICC_PROFILE"], ["png", "iCCP"], ["webp", "ICCP"]]) {
  test(`an iPhone photo keeps its Display P3 colours as ${format} and leaves private details behind`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Desktop test WebKit has no Display P3 canvas. Safari is a device check.");
    const sent: string[] = [];
    page.on("request", request => { if (request.method() !== "GET" || !/^(http:\/\/localhost|blob:|data:)/.test(request.url())) sent.push(request.url()); });
    await stubDecoder(page);
    await page.goto("/heic-to-jpg");
    await convert(page, photo, format);
    const bytes = await save(page);
    const text = bytes.toString("latin1");
    expect(text).toContain(marker);
    expect(text).not.toMatch(/PRIVATE-LOCATION|Exif\0|GPS/);
    const found = await readPatches(page, bytes, "display-p3");
    PATCHES.forEach((color, index) => color.forEach((value, channel) => expect(Math.abs(found[index][channel] - value * 255)).toBeLessThanOrEqual(3)));
    await expect(page.getByText(converted)).toHaveCount(0);
    expect(sent).toEqual([]);
  });
}

test("without a Display P3 canvas the photo becomes correct sRGB and says so", async ({ page, browserName }) => {
  await stubDecoder(page, browserName === "chromium" ? { blockP3: true } : { p3: false });
  await page.goto("/heic-to-jpg");
  await convert(page, photo);
  const bytes = await save(page);
  await expect(page.getByText(converted)).toBeVisible();
  if (browserName !== "chromium") return;
  // Clear the stub so the reader below is not blocked too.
  const found = await readPatches(page, bytes, "srgb");
  // Display P3 0.8/0.6/0.5 and 0.2/0.4/0.6 expressed in sRGB; pure red is clipped at the sRGB edge.
  for (const [index, expected] of [[0, [255, 0, 0]], [4, [213, 150, 122]], [5, [128, 128, 128]], [6, [26, 104, 157]]] as const) {
    expected.forEach((value, channel) => expect(Math.abs(found[index][channel] - value)).toBeLessThanOrEqual(4));
  }
});

test("an sRGB photo converts as before, without a colour notice", async ({ page }) => {
  await stubDecoder(page, { p3: false });
  await page.goto("/heic-to-jpg");
  await convert(page, { ...photo, color: { nclx: [1, 13, 6] } });
  const found = await readPatches(page, await save(page), "srgb");
  PATCHES.forEach((color, index) => color.forEach((value, channel) => expect(Math.abs(found[index][channel] - value * 255)).toBeLessThanOrEqual(6)));
  await expect(page.getByText(converted)).toHaveCount(0);
});

test("a 24 MP iPhone photo converts and the result works in other tools", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "One full-size run is enough; the limit itself has unit tests.");
  test.setTimeout(120_000);
  await stubDecoder(page, { width: 5712, height: 4284 });
  await page.goto("/heic-to-jpg");
  await convert(page, IPHONE_24MP);
  await expect(page.getByText(/^5712 × 4284 px · .* · Ready$/)).toBeVisible({ timeout: 60_000 });
  const buffer = await save(page);

  await page.goto("/image-resizer");
  await page.getByLabel("Choose images", { exact: true }).setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer });
  await page.getByRole("button", { name: "Resize images" }).click();
  // Image Resizer starts at half size, and says so before any work.
  await expect(page.getByTestId("resize-plan")).toHaveText("Dimensions: 5712 × 4284 → 2856 × 2142 px");
  await expect(page.getByText(/^2856 × 2142 px · .* · Ready$/)).toBeVisible({ timeout: 60_000 });

  await page.goto("/jpg-to-pdf");
  await page.getByLabel("Add images", { exact: true }).setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer });
  await expect(page.getByRole("list", { name: "Page order" }).getByRole("listitem")).toHaveCount(1);
  const create = page.getByRole("button", { name: "Create PDF" });
  const download = page.getByRole("button", { name: /^Download/ }).first();
  await create.click();
  await expect(download).toBeVisible({ timeout: 60_000 });
  // At original size the page itself is 24 MP. A margin would add to it and pass the limit.
  await page.getByLabel("Paper", { exact: true }).selectOption("original");
  await page.getByLabel("Margin (mm)", { exact: true }).fill("0");
  await expect(download).toHaveCount(0);
  await create.click();
  await expect(download).toBeVisible({ timeout: 60_000 });
});

test("a 48 MP photo is refused with a way forward", async ({ page }) => {
  await stubDecoder(page, { p3: false });
  await page.goto("/heic-to-jpg");
  await convert(page, { ...photo, width: 8064, height: 6048 });
  await expect(page.getByText(/larger than 24 MP/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Download", exact: true })).toHaveCount(0);
});

for (const path of ["/heic-to-jpg", "/image-resizer"]) {
  test(`${path} offers WebP only where the browser can create it`, async ({ page, browser }) => {
    await page.goto(path);
    const format = page.getByLabel("Format", { exact: true });
    const same = path === "/image-resizer" ? ["Original"] : [];
    await expect(format.locator("option")).toHaveText([...same, "JPEG", "PNG", "WebP"]);
    await expect(page.getByText(/This browser cannot create WebP/)).toHaveCount(0);

    // Safari answers an unsupported type with a PNG, as the HTML standard requires.
    const safari = await browser.newPage();
    await safari.addInitScript(() => {
      const toBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (done, type, quality) { return toBlob.call(this, done, type === "image/webp" ? "image/png" : type, quality); };
      if (typeof OffscreenCanvas !== "function") return;
      const convertToBlob = OffscreenCanvas.prototype.convertToBlob;
      OffscreenCanvas.prototype.convertToBlob = function (options) { return convertToBlob.call(this, options?.type === "image/webp" ? { ...options, type: "image/png" } : options); };
    });
    await safari.goto(new URL(path, page.url()).toString());
    await expect(safari.getByText(/This browser cannot create WebP/)).toBeVisible();
    await expect(safari.getByLabel("Format", { exact: true }).locator("option")).toHaveText([...same, "JPEG", "PNG"]);
    await safari.close();
  });
}

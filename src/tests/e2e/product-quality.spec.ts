/** Phase 1 product quality: honest compression, predictable resizing, a clean demo and a compact consent panel. */
import { expect as baseExpect, test, type Page } from "@playwright/test";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

// WebKit can hydrate after the default 5s assertion window.
const expect = baseExpect.configure({ timeout: 20_000 });
const FIXTURES = join(process.cwd(), "src/tests/fixtures");
const PHONE = join(FIXTURES, "ocr/phone-settings-2x/image.png");
const reject = (page: Page) => page.addInitScript(() => localStorage.setItem("shotexa.analytics-consent.v1", "rejected"));

/** Colour noise with soft alpha: no lossless PNG writer can make this meaningfully smaller. */
function incompressible() {
  const image = new PNG({ width: 160, height: 120 });
  let seed = 0x9e3779b9;
  for (let i = 0; i < image.data.length; i++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; image.data[i] = seed & 255; }
  return PNG.sync.write(image, { deflateLevel: 9, filterType: 0 });
}

test.describe("compress", () => {
  test("the default makes a screenshot smaller without changing one pixel or uploading anything", async ({ page }) => {
    await reject(page);
    await page.goto("/compress-screenshot");
    const sent: string[] = [];
    page.on("request", (request) => { if (request.method() !== "GET" && !/insights|3e5b8101dc4b4d62/.test(request.url())) sent.push(request.url()); });
    await page.getByTestId("file-input").setInputFiles(PHONE);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").first().click()]);
    const output = readFileSync(await download.path());
    expect(output.length).toBeLessThan(statSync(PHONE).size * 0.9);
    const before = PNG.sync.read(readFileSync(PHONE)), after = PNG.sync.read(output);
    expect([after.width, after.height]).toEqual([before.width, before.height]);
    expect(after.data.equals(before.data)).toBe(true);
    await expect(page.getByTestId("encode-no-saving")).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test("says so and downloads nothing when there is no meaningful saving, then respects the person's choice", async ({ page }) => {
    await reject(page);
    await page.goto("/compress-screenshot");
    const source = incompressible();
    await page.getByTestId("file-input").setInputFiles({ name: "noise.png", mimeType: "image/png", buffer: source });
    let downloads = 0;
    page.on("download", () => { downloads += 1; });
    await page.getByTestId("export").first().click();
    await expect(page.getByTestId("encode-no-saving")).toContainText(/already/);
    await page.waitForTimeout(500);
    expect(downloads).toBe(0);
    const anyway = page.getByTestId("export").first();
    await expect(anyway).toContainText(/anyway/);
    const [download] = await Promise.all([page.waitForEvent("download"), anyway.click()]);
    const output = readFileSync(await download.path());
    expect(output.length).toBeLessThanOrEqual(source.length);
    expect(PNG.sync.read(output).data.equals(PNG.sync.read(source).data)).toBe(true);
    await expect(page.getByText(/Copy saved, with no meaningful size change/)).toBeVisible();
  });

  test("the phone action bar names the choice after a no-saving result", async ({ page }) => {
    await reject(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/compress-screenshot");
    await page.getByTestId("file-input").setInputFiles({ name: "noise.png", mimeType: "image/png", buffer: incompressible() });
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await expect(page.getByTestId("encode-no-saving")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save anyway" })).toBeVisible();
  });
});

test.describe("image resizer", () => {
  test("the default halves the dimensions, keeps the format and is smaller", async ({ page }) => {
    await reject(page);
    await page.goto("/image-resizer");
    await page.locator('input[type="file"]').first().setInputFiles(PHONE);
    const source = PNG.sync.read(readFileSync(PHONE));
    const width = Math.round(source.width / 2), height = Math.round(source.height / 2);
    await expect(page.getByTestId("resize-plan")).toContainText(`${width} × ${height} px`);
    await page.getByRole("button", { name: "Resize images" }).click();
    await expect(page.getByTestId("resize-size-change")).toContainText(/smaller than the original/);
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download", exact: true }).click()]);
    expect(download.suggestedFilename()).toMatch(/\.png$/);
    const output = readFileSync(await download.path());
    expect(output.length).toBeLessThan(statSync(PHONE).size);
    const image = PNG.sync.read(output);
    expect([image.width, image.height]).toEqual([width, height]);
  });

  test("a result that grows is announced with the reason, never silent", async ({ page }) => {
    await reject(page);
    await page.goto("/image-resizer");
    await page.locator('input[type="file"]').first().setInputFiles(join(FIXTURES, "ocr/code-dark/image.png"));
    await page.getByLabel("Scale (%)").fill("200");
    await expect(page.getByTestId("resize-plan")).toContainText("2000 × 800 px");
    await page.getByRole("button", { name: "Resize images" }).click();
    await expect(page.getByTestId("resize-size-change")).toContainText(/larger than the original .*It has more pixels/);
    await expect(page.getByRole("button", { name: "Download", exact: true })).toBeVisible();
  });

  test("a WebP that this browser must save as PNG is explained, not blamed on the format choice", async ({ page }) => {
    await reject(page);
    // Safari answers a WebP request with a PNG.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (callback, type, quality) { return original.call(this, callback, type === "image/webp" ? "image/png" : type, quality); };
    });
    await page.goto("/image-resizer");
    // A 48 × 48 WebP of random colours, embedded because not every engine can write one.
    const webp = Buffer.from("UklGRs4AAABXRUJQVlA4IMIAAACwAwCdASowADAAD8D+JbF2cU117L3LS3AnTA5WZn5zSb4Ue/4K4ADGiDVQAgybhGO79whmtMeKu7NHgD4SqvSOdUaTFserMKoioEiS52EEZCfvLFEKtGi0AEFtr7iRPi9SLKlaMAmxeNl76ZZXRl8IY0dlEjdgf4GT+0ftROnBo6s436ekXbeAyyGu01AjbYYc1uo8E3W+kQ5ixIZN2vm7XUX85LUTLat1vNBQoS27hYQJ4HM0pAdlcE+I2RGk+QAAAA==", "base64");
    await page.locator('input[type="file"]').first().setInputFiles({ name: "photo.webp", mimeType: "image/webp", buffer: webp });
    await page.getByRole("button", { name: "Resize images" }).click();
    await expect(page.getByTestId("resize-size-change")).toContainText(/larger than the original .*saves WebP images as PNG/);
  });
});

test.describe("analytics choices on phones", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  for (const [width, height, share] of [[390, 844, 0.17], [360, 640, 0.24], [320, 568, 0.3]] as const) {
    test(`stays compact with two equal choices at ${width}px`, async ({ page }) => {
      await page.route(/googletagmanager|google-analytics|_vercel\/insights|3e5b8101dc4b4d62/, (route) => route.abort());
      await page.setViewportSize({ width, height });
      await page.goto("/");
      const panel = page.getByRole("region", { name: "Analytics choices" });
      await expect(panel).toBeVisible();
      expect((await panel.boundingBox())!.height / height).toBeLessThanOrEqual(share);
      const no = panel.getByRole("button", { name: "Reject Google Analytics" }), yes = panel.getByRole("button", { name: "Accept Google Analytics" });
      const [a, b] = [(await no.boundingBox())!, (await yes.boundingBox())!];
      expect(Math.abs(a.width - b.width)).toBeLessThan(1);
      expect(a.height).toBe(b.height);
      expect(a.y).toBe(b.y);
      expect(a.height).toBeGreaterThanOrEqual(44);
      const look = (button: typeof no) => button.evaluate((node) => { const s = getComputedStyle(node); return [s.backgroundColor, s.color, s.borderColor, s.fontSize, s.fontWeight].join("|"); });
      expect(await look(no)).toBe(await look(yes));
      for (const button of [no, yes]) expect(await button.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
      await expect(panel.getByRole("link", { name: "Privacy details" })).toHaveAttribute("href", "/privacy");
      await expect(panel).toContainText("Vercel Analytics counts");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }

  test("leaves a tool's Files, Settings and Export bar usable before any choice", async ({ page }) => {
    await page.route(/googletagmanager|google-analytics|_vercel\/insights|3e5b8101dc4b4d62/, (route) => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/compress-screenshot");
    await page.getByTestId("file-input").setInputFiles(PHONE);
    const panel = page.getByRole("region", { name: "Analytics choices" });
    await expect(panel).toBeVisible();
    const save = page.getByRole("button", { name: "Export", exact: true });
    await expect(save).toBeVisible();
    const box = (await panel.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual((await save.boundingBox())!.y);
    await page.getByTestId("mobile-inspector-trigger").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    // Reaching the bar by keyboard must not move the page behind it.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByTestId("mobile-inspector-trigger").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await Promise.all([page.waitForEvent("download"), save.click()]);
  });

  test("keyboard focus is never hidden behind the panel", async ({ page }) => {
    await page.route(/googletagmanager|google-analytics|_vercel\/insights|3e5b8101dc4b4d62/, (route) => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const panel = page.getByRole("region", { name: "Analytics choices" });
    await expect(panel).toBeVisible();
    const top = (await panel.boundingBox())!.y;
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      // The correction runs in the next frame, which can be late on a busy machine: judge where focus settles.
      await expect.poll(() => page.evaluate((edge) => {
        const node = document.activeElement;
        if (!node || node === document.body || node.closest("[data-analytics-panel]")) return null;
        const box = node.getBoundingClientRect();
        return box.height > 0 && box.top >= edge ? node.textContent : null;
      }, top), { timeout: 2_000 }).toBeNull();
    }
  });
});

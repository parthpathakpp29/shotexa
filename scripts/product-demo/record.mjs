/**
 * Records the homepage product demo from the real app, using only the invented order in
 * sample-order.html. It captures the page itself, never a desktop: no browser window, bookmarks,
 * file picker, taskbar or address can end up in the result.
 *
 *   npm run build && npx next start -p 3210
 *   node scripts/product-demo/record.mjs http://localhost:3210 <work-folder>
 *   python scripts/product-demo/compose.py <work-folder> public/product
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const [base, folder] = process.argv.slice(2);
if (!base || !folder) throw new Error("Usage: node record.mjs <base-url> <work-folder>");
const out = resolve(folder);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const order = await browser.newPage({ viewport: { width: 900, height: 760 } });
await order.goto(pathToFileURL(resolve(import.meta.dirname, "sample-order.html")).href);
const height = await order.evaluate(() => document.documentElement.scrollHeight);
const parts = [["order-top.png", 0], ["order-bottom.png", height - 760]];
for (const [name, y] of parts) await order.screenshot({ path: join(out, name), fullPage: true, clip: { x: 0, y, width: 900, height: 760 } });

const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.25, acceptDownloads: true, reducedMotion: "reduce" });
await context.addInitScript(() => localStorage.setItem("shotexa.analytics-consent.v1", "rejected"));
const page = await context.newPage();
page.setDefaultTimeout(20_000);
const external = [];
page.on("request", (request) => { if (!request.url().startsWith(base) && !/^(blob|data):/.test(request.url())) external.push(request.url()); });

const steps = [];
/** Capture the current screen and how long to stay on it. */
async function shot(hold, caption) {
  const image = `step-${String(steps.length).padStart(2, "0")}.png`;
  await page.screenshot({ path: join(out, image) });
  steps.push({ image, hold, caption });
}
/** Click, and remember where, so the composer can draw the pointer travelling there. */
async function click(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  steps.at(-1).click = [box.x + box.width / 2, box.y + box.height / 2];
  await locator.click();
}
const openTool = async (name, caption) => {
  await click(page.locator("header button").filter({ hasText: /Smart Stitch|Safe Share|Compress/ }).first());
  await page.waitForTimeout(350);
  const item = page.getByRole("menuitem", { name }).or(page.getByRole("link", { name })).first();
  await item.scrollIntoViewIfNeeded();
  await shot(0.25, caption);
  await click(item);
};
const dismissToasts = async () => {
  for (const close of await page.getByRole("button", { name: /dismiss|close/i }).all()) await close.click({ timeout: 800 }).catch(() => undefined);
  await page.mouse.move(640, 700);
  await page.waitForTimeout(350);
};

const JOIN = "1. Join two screenshots", HIDE = "2. Hide private details", SHRINK = "3. Shrink the file";
await page.goto(`${base}/stitch-screenshots`);
await page.waitForTimeout(800);
await page.getByTestId("file-input").setInputFiles(parts.map(([name]) => join(out, name)));
await page.getByText(/High confidence/).first().waitFor();
await page.getByText("2 screenshots added to workspace").waitFor({ state: "hidden" });
await page.waitForTimeout(500);
await dismissToasts();
await shot(2.6, JOIN);
await click(page.getByTestId("export").first());
await page.waitForTimeout(1500);
await shot(1.2, JOIN);
await dismissToasts();
await openTool(/^Safe Share/, HIDE);
await page.waitForTimeout(2500);
// The sample has no codes, and some browsers cannot look for them.
await page.getByLabel("Find QR and barcodes").uncheck();
await shot(0.9, HIDE);
const scan = page.getByRole("button", { name: /Scan screenshot/ });
await scan.scrollIntoViewIfNeeded();
await page.waitForTimeout(200);
await shot(0.3, HIDE);
await click(scan);
await page.getByText(/2 findings to review/).first().waitFor({ timeout: 45_000 });
const apply = page.getByRole("button", { name: /Redact Selected/ });
await apply.scrollIntoViewIfNeeded();
await dismissToasts();
await shot(2.2, HIDE);
await click(apply);
await page.waitForTimeout(1200);
await dismissToasts();
await shot(2.2, HIDE);
await click(page.getByTestId("export").first());
await page.getByText(/verified|safe copy (is )?ready|Safe copy/i).first().waitFor();
await page.waitForTimeout(4000);
await dismissToasts();
// Safe Share only saves after the person confirms they looked at the final pixels.
const reviewed = page.getByRole("checkbox", { name: /inspected|reviewed|checked/i });
await reviewed.scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await shot(1.4, HIDE);
await click(reviewed);
await page.waitForTimeout(300);
await shot(0.4, HIDE);
await click(page.getByTestId("export").first());
await page.waitForTimeout(3000);
await dismissToasts();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await shot(0.4, HIDE);
await openTool(/^Compress(?! PDF)/, SHRINK);
await page.waitForTimeout(2500);
await shot(0.8, SHRINK);
await click(page.getByTestId("export").first());
await page.getByTestId("encode-comparison").waitFor();
await page.waitForTimeout(1500);
await dismissToasts();
await page.getByTestId("encode-comparison").scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
await shot(3.4, SHRINK);

writeFileSync(join(out, "steps.json"), JSON.stringify(steps, null, 1));
console.log(`${steps.length} steps, external requests: ${external.length}`);
await browser.close();

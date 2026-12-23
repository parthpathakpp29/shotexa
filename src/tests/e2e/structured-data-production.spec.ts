import { expect, test, type BrowserContext, type Page, type TestInfo } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";

const CAPTURE = !!process.env.CAPTURE_V2D;
const SHOTS = join(process.cwd(), "docs/v2-structured-data/screenshots");

async function fixture(context: BrowserContext, testInfo: TestInfo, kind: "table" | "document" | "fields" | "multiple" = "table") {
  const maker = await context.newPage(); await maker.setViewportSize({ width: 1200, height: 760 });
  const content = kind === "table" ? `<div class="row head"><b>Product</b><b>Price</b><b>Revenue</b></div><div class="row"><span>Starter</span><span>$10</span><span>$4,200</span></div><div class="row"><span>Pro</span><span>$29</span><span>$8,100</span></div>`
    : kind === "fields" ? `<div class="field"><b>Name:</b><span>Parth Pathak</span></div><div class="field"><b>Email:</b><span>example@example.test</span></div><div class="field"><b>Plan:</b><span>Pro</span></div><div class="field"><b>Status:</b><span>Active</span></div>`
    : kind === "document" ? `<h1>Release Notes</h1><p>Shotexa keeps processing local.</p><p>- Faster review</p><p>- Editable output</p><pre>const privateMode = true;</pre>`
    : `<h2>Quarter one</h2><div class="row head"><b>Plan</b><b>Users</b></div><div class="row"><span>Free</span><span>120</span></div><div class="gap"></div><h2>Quarter two</h2><div class="row head"><b>Plan</b><b>Users</b></div><div class="row"><span>Pro</span><span>80</span></div>`;
  await maker.setContent(`<style>body{margin:0;padding:58px;background:white;color:#171310;font:38px/1.45 Arial,sans-serif}.row{display:grid;grid-template-columns:330px 220px 300px;gap:36px;margin:22px 0}.field{display:grid;grid-template-columns:230px 600px;gap:30px;margin:24px 0}h1,h2{margin:0 0 28px}p{margin:18px 0}pre{font:32px/1.5 monospace;margin-top:28px}.gap{height:150px}</style>${content}`);
  const path = testInfo.outputPath(`structured-${kind}.png`); await maker.screenshot({ path }); await maker.close(); return path;
}
async function open(page: Page, image: string) { await page.goto("/screenshot-to-data"); await page.getByTestId("file-input").setInputFiles(image); await expect(page.getByTestId("structured-workspace")).toBeVisible({ timeout: 30_000 }); }
async function analyze(page: Page) { await page.getByTestId("extract-structured").click(); await expect(page.getByRole("table", { name: "Editable extracted table" }).or(page.getByLabel("Structured output editor").locator("textarea").first())).toBeVisible({ timeout: 180_000 }); }
async function shot(page: Page, testInfo: TestInfo, name: string) { if (!CAPTURE || testInfo.project.name !== "chromium") return; mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: join(SHOTS, name), fullPage: false }); }

test.describe("Shotexa V2.0D Screenshot to Data", () => {
  test.use({ viewport: { width: 1440, height: 960 } });
  test("table → source-linked edit → CSV, JSON and lazy XLSX exports", async ({ page, context }, testInfo) => {
    test.setTimeout(300_000); const posted: string[] = []; page.on("request", (request) => { if (!['GET', 'HEAD'].includes(request.method()) && request.postDataBuffer()?.length) posted.push(request.url()); });
    await open(page, await fixture(context, testInfo)); await analyze(page);
    const table = page.getByRole("table", { name: "Editable extracted table" }); await expect(table).toBeVisible();
    const starter = table.getByRole("textbox", { name: /row 2 column 1/i }); await starter.fill("Starter edited");
    await expect(page.getByTestId("structured-source").locator("div.absolute").last()).toBeVisible();
    const [csv] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); expect(csv.suggestedFilename()).toMatch(/\.csv$/); expect(readFileSync((await csv.path())!, "utf8")).toContain("Starter edited");
    await page.getByRole("button", { name: "JSON", exact: true }).click(); const jsonPreview = page.getByTestId("structured-export-preview"); await expect(jsonPreview).toContainText("Starter edited"); await jsonPreview.scrollIntoViewIfNeeded(); await shot(page, testInfo, "02-json-preview.png"); const [json] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); expect(JSON.parse(readFileSync((await json.path())!, "utf8").replace(/^\uFEFF/, ""))[0].product).toBe("Starter edited");
    await page.getByRole("button", { name: "XLSX", exact: true }).click(); const [xlsx] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); const archive = unzipSync(new Uint8Array(readFileSync((await xlsx.path())!))); expect(Object.keys(archive)).toContain("xl/worksheets/sheet1.xml");
    expect(posted).toEqual([]); await shot(page, testInfo, "01-table-editor.png");
  });

  test("document and key/value screenshots produce editable Markdown and JSON", async ({ page, context }, testInfo) => {
    test.setTimeout(300_000); await open(page, await fixture(context, testInfo, "document")); await page.getByLabel("Extraction mode").selectOption("document"); await page.getByRole("button", { name: "Analyze screenshot" }).click(); await expect(page.getByLabel("Structured output editor").locator("textarea").first()).toBeVisible({ timeout: 180_000 });
    const first = page.getByLabel("Structured output editor").locator("textarea").first(); await first.fill("Release Notes Edited"); await page.getByRole("button", { name: "Markdown", exact: true }).click(); const markdownPreview = page.getByLabel("Markdown export preview"); await expect(markdownPreview).toContainText("Release Notes Edited"); await markdownPreview.scrollIntoViewIfNeeded(); await shot(page, testInfo, "03-markdown-preview.png"); const [markdown] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); expect(readFileSync((await markdown.path())!, "utf8")).toContain("Release Notes Edited");
    await open(page, await fixture(context, testInfo, "fields")); await page.getByLabel("Extraction mode").selectOption("key-value"); await page.getByRole("button", { name: "Analyze screenshot" }).click(); await expect(page.getByLabel("Key 1")).toBeVisible({ timeout: 180_000 }); await page.getByRole("button", { name: "JSON", exact: true }).click(); const [json] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); expect(readFileSync((await json.path())!, "utf8")).toContain('"plan"');
  });

  test("region selection, multiple tables and uncertainty review stay available", async ({ page, context }, testInfo) => {
    test.setTimeout(300_000); await open(page, await fixture(context, testInfo, "multiple")); await page.getByRole("button", { name: "Select region" }).click(); const source = page.getByTestId("structured-source"); const box = (await source.boundingBox())!; await page.mouse.move(box.x + 5, box.y + 5); await page.mouse.down(); await page.mouse.move(box.x + box.width * .92, box.y + box.height * .45, { steps: 6 }); await page.mouse.up(); await page.getByTestId("extract-structured").click(); await expect(page.getByLabel("Structured output editor").getByRole("textbox").first()).toBeVisible({ timeout: 180_000 });
    await expect(page.getByText(/confidence/).first()).toBeVisible(); await shot(page, testInfo, "04-region-review.png");
    await page.getByRole("button", { name: "Use entire screenshot" }).click(); await page.getByRole("button", { name: "Analyze screenshot" }).click(); await expect(page.getByRole("tab", { name: "Table 2" })).toBeVisible({ timeout: 180_000 }); await page.getByRole("tab", { name: "Table 2" }).click(); await shot(page, testInfo, "05-multiple-tables.png");
    await page.getByRole("checkbox", { name: "Export every table as a ZIP" }).check(); const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]); const archive = unzipSync(new Uint8Array(readFileSync((await download.path())!))); expect(Object.keys(archive)).toHaveLength(2);
  });

  test("custom workflow reuses structured extraction and CSV adapters", async ({ page, context }, testInfo) => {
    test.setTimeout(300_000); const image = await fixture(context, testInfo);
    await page.goto("/workflows"); await page.getByRole("button", { name: /^Custom workflow/ }).click(); await page.getByLabel("Workflow name").fill("Extract my table");
    await page.getByLabel("Workflow action").selectOption("structured-extract"); await page.getByRole("button", { name: "Add step" }).click();
    await page.getByLabel("Workflow action").selectOption("export-csv"); await page.getByRole("button", { name: "Add step" }).click(); await page.getByRole("button", { name: "Save workflow" }).click();
    const card = page.getByRole("heading", { name: "Extract my table" }).locator("xpath=ancestor::article"); await card.getByRole("button", { name: "Run" }).click(); await page.getByTestId("file-input").setInputFiles(image); await page.getByRole("button", { name: "Start Extract my table" }).click();
    await expect(page.getByTestId("workflow-complete")).toContainText("Structured data detected as table", { timeout: 180_000 }); await expect(page.getByTestId("workflow-complete")).toContainText("CSV generated");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download output" }).click()]); expect(download.suggestedFilename()).toBe("extracted-data.csv");
  });
});

test.describe("Shotexa V2.0D region selection", () => {
  test.use({ viewport: { width: 1440, height: 960 } });

  type Step = [type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", x: number, y: number, pointerId?: number];
  // Dispatches every step in one task, so React cannot redraw between them. Positions are fractions of the source.
  async function burst(page: Page, steps: Step[]) {
    await page.getByTestId("structured-source").evaluate((element, list) => {
      element.setPointerCapture = () => {};
      const box = element.getBoundingClientRect();
      for (const [type, x, y, pointerId = 1] of list) element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, isPrimary: pointerId === 1, button: 0, buttons: type === "pointerdown" || type === "pointermove" ? 1 : 0, clientX: box.x + x * box.width, clientY: box.y + y * box.height }));
    }, steps);
  }
  async function expectRegion(page: Page, x: number, y: number, w: number, h: number) {
    const label = page.getByText(/^x \d+ · y \d+ · \d+ × \d+ px$/);
    await expect(label).toBeVisible();
    // The fixture is captured at the browser's pixel ratio, so its size differs between projects.
    const size = await page.getByRole("region", { name: "Source screenshot" }).getByText(/^\d+ × \d+ px$/).innerText();
    const [width, height] = size.match(/\d+/g)!.map(Number);
    // Polled, because an earlier selection's label can still be on screen.
    await expect.poll(async () => {
      const found = (await label.innerText()).match(/\d+/g)!.map(Number);
      return Math.max(...[x * width, y * height, w * width, h * height].map((expected, index) => Math.abs(found[index] - expected))) / width;
    }).toBeLessThanOrEqual(.0025);
    await expect(page.getByRole("button", { name: "Select region" })).toBeVisible();
  }
  async function expectNoRegion(page: Page) {
    // Two frames let any late update land before absence is checked.
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expect(page.getByRole("button", { name: "Use entire screenshot" })).toBeDisabled();
    await expect(page.getByTestId("structured-source").locator(":scope > div")).toHaveCount(0);
  }
  test.beforeEach(async ({ page, context }, testInfo) => {
    await open(page, await fixture(context, testInfo));
    await page.getByRole("button", { name: "Select region" }).click();
  });

  test("a rapid drag keeps the area up to the release point", async ({ page }) => {
    await burst(page, [["pointerdown", .1, .1], ["pointermove", .3, .3], ["pointerup", .6, .5]]);
    await expectRegion(page, .1, .1, .5, .4);
  });

  test("a normal drag previews and keeps the selected area", async ({ page }) => {
    const source = page.getByTestId("structured-source"), box = (await source.boundingBox())!;
    await page.mouse.move(box.x + box.width * .7, box.y + box.height * .6); await page.mouse.down();
    await page.mouse.move(box.x + box.width * .4, box.y + box.height * .4);
    // Pointer down draws an empty preview, so wait until the dragged area itself is visible.
    await expect.poll(async () => (await source.locator(":scope > div").boundingBox())?.width ?? 0).toBeGreaterThan(box.width * .25);
    await page.mouse.move(box.x + box.width * .2, box.y + box.height * .2); await page.mouse.up();
    await expectRegion(page, .2, .2, .5, .4);
  });

  test("a cancelled drag, a second pointer and a click select nothing", async ({ page }) => {
    await burst(page, [["pointerdown", .1, .1], ["pointermove", .6, .6], ["pointercancel", 0, 0], ["pointermove", .8, .8], ["pointerup", .8, .8]]);
    await expectNoRegion(page);
    await burst(page, [["pointerdown", .1, .1], ["pointermove", .5, .5], ["pointerup", .9, .9, 2], ["pointercancel", 0, 0]]);
    await expectNoRegion(page);
    await burst(page, [["pointerdown", .5, .5], ["pointerup", .5, .5]]);
    await expectNoRegion(page);
    // Leaving selection mode during a drag discards it, even though the pointer is released later.
    await burst(page, [["pointerdown", .1, .1], ["pointermove", .6, .6]]);
    await page.getByRole("button", { name: "Cancel selection" }).press("Enter");
    await burst(page, [["pointerup", .6, .6]]);
    await expectNoRegion(page);
    // Selection still works afterwards.
    await page.getByRole("button", { name: "Select region" }).click();
    await burst(page, [["pointerdown", .2, .2], ["pointermove", .5, .5], ["pointerup", .7, .6]]);
    await expectRegion(page, .2, .2, .5, .4);
  });

  test("each new selection replaces the last one", async ({ page }) => {
    for (const [index, [x, y, right, bottom]] of [[.1, .1, .5, .5], [.3, .2, .9, .8], [.05, .6, .4, .95]].entries()) {
      if (index) await page.getByRole("button", { name: "Select region" }).click();
      await burst(page, [["pointerdown", x, y], ["pointermove", (x + right) / 2, (y + bottom) / 2], ["pointerup", right, bottom]]);
      await expectRegion(page, x, y, right - x, bottom - y);
      await expect(page.getByTestId("structured-source").locator(":scope > div")).toHaveCount(1);
    }
    await page.getByRole("button", { name: "Use entire screenshot" }).click();
    await expectNoRegion(page);
  });
});

test.describe("Shotexa V2.0D mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test("390px exposes source, scrolling table editor, review and every export format", async ({ page, context }, testInfo) => {
    test.setTimeout(300_000); await open(page, await fixture(context, testInfo)); await analyze(page); await expect(page.getByTestId("structured-table-scroll")).toBeVisible(); await page.getByTestId("mobile-inspector-trigger").click(); const sheet = page.getByRole("dialog", { name: "Data settings" });
    for (const name of ["CSV", "TSV", "XLSX", "JSON", "Markdown", "Text"]) await expect(sheet.getByRole("button", { name, exact: true })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await shot(page, testInfo, "06-mobile-data.png");
    for (const viewport of [{ width: 320, height: 700 }, { width: 360, height: 800 }, { width: 414, height: 896 }]) { await page.setViewportSize(viewport); await expect(sheet.getByRole("button", { name: "XLSX", exact: true })).toBeVisible(); await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
  });
});

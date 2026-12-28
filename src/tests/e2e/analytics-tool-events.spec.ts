/**
 * Drives every tool the way a visitor would and checks the exact list of analytics events.
 * Google's script is replaced by an empty one, so nothing leaves this machine.
 */
import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument } from "pdf-lib";
import { PNG } from "pngjs";
import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { TOOL_LIST } from "@/config/tools";

const expect = baseExpect.configure({ timeout: 60_000 });
const FIXTURES = join(process.cwd(), "src/tests/fixtures");
const RECEIPT = join(FIXTURES, "ocr/receipt/image.png");
// Everything a visitor supplies carries this word, so one search proves none of it was sent.
const SECRET = "zebraquartz";

test.use({ viewport: { width: 1440, height: 960 }, actionTimeout: 30_000 });

type Sent = { name: string; params: Record<string, string> };
const events = (page: Page): Promise<Sent[]> => page.evaluate(() => (window.dataLayer ?? [])
  .map((entry) => Array.from(entry as ArrayLike<unknown>))
  .filter((entry) => entry[0] === "event" && entry[1] !== "page_view")
  .map((entry) => ({ name: String(entry[1]).replace(/^tool_/, "").replace(/^processing_/, ""), params: entry[2] as Record<string, string> })));
const names = async (page: Page) => (await events(page)).map((event) => event.name);

const text = (path: string, name: string, mimeType = "image/png") => ({ name: `${SECRET}-${name}`, mimeType, buffer: readFileSync(path) });
function picture(name: string, shade = 40, width = 480, height = 320) {
  const png = new PNG({ width, height });
  for (let i = 0; i < png.data.length; i += 4) png.data.set([shade, (i / 4) % 251, (i >> 9) % 251, 255], i);
  return { name: `${SECRET}-${name}.png`, mimeType: "image/png", buffer: PNG.sync.write(png) };
}
async function pdf(name: string, pages = 2) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]).drawText(SECRET, { x: 20, y: 300 });
  return { name: `${SECRET}-${name}.pdf`, mimeType: "application/pdf", buffer: Buffer.from(await doc.save({ useObjectStreams: false })) };
}
const svg = { name: `${SECRET}.svg`, mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="40" height="40" fill="red"/></svg>') };
async function encoded(page: Page, type: "image/jpeg" | "image/webp") {
  const bytes = await page.evaluate(async (mime) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 120, height: 80 });
    canvas.getContext("2d")!.fillRect(0, 0, 60, 80);
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((value) => resolve(value!), mime));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  }, type);
  return { name: `${SECRET}.${type.slice(6)}`, mimeType: type, buffer: Buffer.from(bytes) };
}

async function open(page: Page, route: string) {
  await page.goto(route);
  await expect.poll(() => names(page)).toContain("page_viewed");
}
type Files = Parameters<Locator["setInputFiles"]>[0];
const add = (page: Page, files: Files) => page.getByTestId("file-input").setInputFiles(files);
const press = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();
async function save(page: Page, trigger: Locator) {
  await Promise.all([page.waitForEvent("download", { timeout: 120_000 }), trigger.click({ timeout: 90_000 })]);
}
const exportButton = (page: Page) => page.getByTestId("export");
const WORK = ["started", "completed"];
const SEVERAL_FILES = ["page_viewed", "file_added", "started", "batch_started", "completed", "result_downloaded"];
const FULL = ["page_viewed", "file_added", ...WORK, "result_downloaded"];

async function drag(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 6 });
  await page.mouse.up();
}
async function safeShare(page: Page) {
  await add(page, picture("private"));
  await expect(page.getByTestId("redaction-editor")).toBeVisible();
  await page.waitForTimeout(500);
  await drag(page, page.getByTestId("redaction-editor"));
  await exportButton(page).click();
  await page.getByRole("checkbox", { name: /I inspected the final image/ }).check({ timeout: 90_000 });
  await save(page, exportButton(page));
}
const simple = (files: () => Files) => async (page: Page) => { await add(page, files()); await save(page, exportButton(page)); };
const download = (page: Page) => page.getByRole("button", { name: "Download", exact: true }).first();
const raster = (type?: "image/jpeg" | "image/webp") => async (page: Page) => { await add(page, type ? await encoded(page, type) : picture("convert")); await save(page, exportButton(page)); };
async function convertPdf(page: Page) {
  await page.getByLabel("PDF file").setInputFiles(await pdf("pages"));
  await press(page, "Convert");
  await save(page, download(page));
}
async function convertSvg(page: Page) {
  await page.getByLabel("SVG file").setInputFiles(svg);
  await press(page, "Convert");
  await save(page, download(page));
}

/** Page address, what the visitor does, and the events expected after it (FULL when left out). */
const JOURNEYS: Record<string, { run: (page: Page) => Promise<void>; expected?: string[] }> = {
  "/stitch-screenshots": { run: async (page) => { await add(page, [join(FIXTURES, "stitch/chat-light/a.png"), join(FIXTURES, "stitch/chat-light/b.png")]); await save(page, exportButton(page)); } },
  "/combine-screenshots": { run: simple(() => [picture("one"), picture("two", 90)]) },
  "/screenshot-beautifier": { run: simple(() => picture("beauty")) },
  "/compare-screenshots": { run: simple(() => [picture("before"), picture("after", 200)]) },
  "/redact-screenshot": { run: safeShare },
  "/blur-screenshot": { run: safeShare },
  "/remove-image-metadata": { run: async (page) => {
    await add(page, text(join(FIXTURES, "metadata/jpeg/kitchen-sink.jpg"), "gps.jpg", "image/jpeg"));
    await save(page, exportButton(page)); // saves the clean copy itself
  } },
  "/screenshot-to-text": { run: async (page) => {
    await add(page, text(RECEIPT, "receipt.png"));
    await page.getByTestId("extract-text").click();
    await save(page, page.getByTestId("download-txt"));
  } },
  "/screenshot-to-data": { run: async (page) => {
    await add(page, text(join(FIXTURES, "ocr/table/image.png"), "table.png"));
    await page.getByTestId("extract-structured").click();
    await expect.poll(() => names(page), { timeout: 120_000 }).toContain("completed");
    await save(page, exportButton(page));
  } },
  "/screenshot-to-pdf": { run: simple(() => picture("page")) },
  // Two screenshots are read, in one pass and with one start and one ending, then the PDF is made.
  "/screenshot-to-searchable-pdf": { expected: ["page_viewed", "file_added", ...WORK, ...WORK, "result_downloaded"], run: async (page) => {
    await add(page, [text(RECEIPT, "a.png"), text(join(FIXTURES, "ocr/code-light/image.png"), "b.png")]);
    await page.getByTestId("extract-for-searchable-pdf").click();
    await expect.poll(() => names(page), { timeout: 150_000 }).toContain("completed");
    await save(page, exportButton(page));
  } },
  "/screenshot-editor": { run: async (page) => { await add(page, picture("edit")); await press(page, "Rotate right"); await save(page, exportButton(page)); } },
  "/annotate-screenshot": { run: async (page) => {
    await add(page, picture("note"));
    await expect(page.getByTestId("annotate-stage")).toBeVisible();
    await page.waitForTimeout(500);
    await drag(page, page.getByTestId("annotate-stage"));
    await save(page, exportButton(page));
  } },
  // Every piece is saved from one press: one download event, however many files arrive.
  "/split-long-screenshot": { run: async (page) => {
    await add(page, picture("long", 40, 400, 4200));
    await exportButton(page).click();
    await expect(page.getByTestId("split-result")).toBeVisible();
    const pieces = await page.getByTestId("split-piece").count();
    expect(pieces).toBeGreaterThan(1);
    let saved = 0;
    page.on("download", () => { saved++; });
    await page.getByTestId("split-download-all").click();
    await expect.poll(() => saved).toBe(pieces);
  } },
  "/compress-screenshot": { run: simple(() => picture("small")) },
  "/convert-screenshot": { run: simple(() => picture("convert")) },
  "/remove-background": { expected: ["page_viewed", "file_added", ...WORK, ...WORK, "result_downloaded"], run: async (page) => {
    await add(page, text(join(FIXTURES, "background-quality/synthetic-signature.png"), "sign.png"));
    await press(page, "Remove background");
    await expect.poll(() => names(page), { timeout: 170_000 }).toContain("completed");
    await save(page, exportButton(page));
  } },
  "/batch-screenshots": { run: async (page) => {
    await add(page, [picture("one"), picture("two", 90), picture("three", 150)]);
    await expect(page.getByTestId("batch-file-list")).toBeVisible();
    await exportButton(page).click();
    await save(page, page.getByTestId("batch-results").getByRole("button", { name: "Download ZIP" }));
  } },
  "/pdf-to-jpg": { run: convertPdf },
  "/svg-to-png": { run: convertSvg },
  "/image-resizer": { expected: SEVERAL_FILES, run: async (page) => {
    await page.getByLabel("Choose images", { exact: true }).setInputFiles([picture("one"), picture("two", 90)]);
    await page.getByRole("button", { name: "Resize images" }).click();
    await save(page, page.getByRole("button", { name: "Download ZIP" }));
  } },
  "/compress-pdf": { run: async (page) => {
    await page.getByLabel("Choose PDF files", { exact: true }).setInputFiles(await pdf("scan"));
    await press(page, "Compress PDFs");
    await save(page, page.getByRole("button", { name: /^Download/ }).first());
  } },
  "/jpg-to-pdf": { expected: SEVERAL_FILES, run: async (page) => {
    await page.getByLabel("Add images", { exact: true }).setInputFiles([picture("one"), picture("two", 90)]);
    await press(page, "Create PDF");
    await save(page, page.getByRole("button", { name: "Download PDF" }));
  } },
  "/merge-pdf": { expected: SEVERAL_FILES, run: async (page) => {
    await page.getByLabel("Add PDFs", { exact: true }).setInputFiles([await pdf("one"), await pdf("two", 1)]);
    await press(page, "Merge PDFs");
    await save(page, page.getByRole("button", { name: "Download PDF" }));
  } },
  // The code redraws on every keystroke; typing must still count as one use.
  "/qr-code-generator": { expected: ["page_viewed", ...WORK, "result_downloaded"], run: async (page) => {
    await page.getByLabel("Website URL", { exact: true }).fill("");
    await page.getByLabel("Website URL", { exact: true }).pressSequentially(`https://example.com/${SECRET}`, { delay: 40 });
    await save(page, page.getByRole("button", { name: /PNG/ }).first());
  } },
  "/qr-code-scanner": { expected: ["page_viewed", "file_added", ...WORK, "result_copied"], run: async (page) => {
    const { default: encodeQr } = await import("qr");
    const rows = encodeQr(SECRET, "raw", { border: 4 }) as boolean[][];
    const scale = 8; const size = rows.length * scale; const png = new PNG({ width: size, height: size });
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = rows[Math.floor(y / scale)][Math.floor(x / scale)] ? 0 : 255; png.data.set([v, v, v, 255], (y * size + x) * 4); }
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByLabel("Choose an image", { exact: true }).setInputFiles({ name: `${SECRET}.png`, mimeType: "image/png", buffer: PNG.sync.write(png) });
    await expect(page.getByText(SECRET).first()).toBeVisible();
    await page.getByRole("button", { name: /^Copy/ }).first().click();
  } },
  // Chromium on Windows cannot decode HEIC, so this journey ends in a reported failure.
  "/heic-to-jpg": { expected: ["page_viewed", "file_added", "started", "failed"], run: async (page) => {
    await page.getByLabel("Choose HEIC files", { exact: true }).setInputFiles({ name: `${SECRET}.heic`, mimeType: "image/heic", buffer: Buffer.from("not a photo") });
    await page.getByRole("button", { name: "Convert images" }).click();
  } },
  "/pdf-to-png": { run: convertPdf },
  "/svg-to-jpg": { run: convertSvg },
  "/webp-to-png": { run: raster("image/webp") },
  "/webp-to-jpg": { run: raster("image/webp") },
  "/png-to-jpg": { run: raster() },
  "/jpg-to-png": { run: raster("image/jpeg") },
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("shotexa.analytics-consent.v1", "accepted");
    localStorage.setItem("shotexa.vercel-analytics-opt-out.v1", "true");
  });
  await page.route("https://www.googletagmanager.com/**", (route) => route.fulfill({ contentType: "application/javascript", body: "" }));
});

test("the journeys below cover every tool and converter page", () => {
  expect(Object.keys(JOURNEYS).sort()).toEqual([...TOOL_LIST.map((tool) => tool.route), ...FORMAT_CONVERSION_LIST.map((item) => `/${item.id}`)].sort());
});

for (const [route, { run, expected = FULL }] of Object.entries(JOURNEYS)) {
  test(`events ${route}`, async ({ page }) => {
    await open(page, route);
    await run(page);
    await expect.poll(() => names(page)).toEqual(expected);
    // Late duplicates would arrive after the last expected event.
    await page.waitForTimeout(700);
    const sent = await events(page);
    expect(sent.map((event) => event.name)).toEqual(expected);
    expect(new Set(sent.map((event) => event.params.tool_id)).size).toBe(1);
    for (const { params } of sent) {
      expect(new URL(params.page_location).pathname).toBe(route);
      expect(Object.keys(params).filter((key) => !["page_location", "page_referrer", "tool_id", "operation", "reason", "duration"].includes(key))).toEqual([]);
    }
    expect(await page.evaluate(() => JSON.stringify((window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>))))).not.toContain(SECRET);
  });
}

test("events cancelled work, a second export and a move to another tool", async ({ page }) => {
  await open(page, "/screenshot-to-text");
  await add(page, text(RECEIPT, "receipt.png"));
  await page.getByTestId("extract-text").click();
  await page.getByRole("button", { name: /^Cancel/ }).first().click();
  await expect.poll(() => names(page)).toEqual(["page_viewed", "file_added", "started", "cancelled"]);

  await open(page, "/screenshot-editor");
  await add(page, picture("edit"));
  await press(page, "Rotate right");
  await save(page, exportButton(page));
  await press(page, "Rotate right");
  await save(page, exportButton(page));
  await page.getByRole("link", { name: /Annotate/ }).first().click();
  await expect(page).toHaveURL(/annotate-screenshot$/);
  await expect.poll(() => names(page)).toEqual([...FULL, ...WORK, "result_downloaded", "page_viewed", "transition"]);
  expect((await events(page)).at(-1)!.params).toMatchObject({ tool_id: "annotate", from_tool: "editor" });
});

test("events stay off without consent", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("shotexa.analytics-consent.v1", "rejected"));
  await page.goto("/convert-screenshot");
  await add(page, picture("convert"));
  await save(page, exportButton(page));
  expect(await page.evaluate(() => window.dataLayer ?? [])).toEqual([]);
});

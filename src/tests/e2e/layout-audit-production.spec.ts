import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TOOL_LIST } from "@/config/tools";
import { UTILITY_TOOLS } from "@/config/utility-tools";
import { FIXTURE_DIR } from "../helpers/stitch-fixtures";
import { PDFDocument } from "pdf-lib";

/**
 * Layout guard for every page and every tool workspace (with its settings open on phones):
 * no label spilling out of its button, no content silently cut off, nothing past the screen
 * edge, and touch-sized targets on phones. Intentional truncation (ellipsis, line clamp) and
 * screen-reader-only text are allowed.
 */
const img = (name: string, rel: string) => ({ name, mimeType: "image/png", buffer: readFileSync(join(FIXTURE_DIR, rel)) });
const ONE = [img("first.png", "chat-light/a.png")];
const TWO = [img("first.png", "chat-light/a.png"), img("second.png", "chat-light/b.png")];
const PAGES = ["/", "/tools", "/workflows", "/privacy", "/alternatives"];
const TOOLS = TOOL_LIST.filter((tool) => tool.status === "live").map((tool) => [tool.route, tool.minFiles === 2 ? TWO : ONE] as const);

/** The V3 utilities have their own pickers. Each entry is the picker label, a source and what shows it was handled. */
const HEIC = { name: "layout.heic", mimeType: "image/heic", buffer: readFileSync(join(process.cwd(), "src/tests/fixtures/conversion/basic-8bit-srgb.heic")) };
const UTILITY_SOURCES: Record<string, readonly [string, "pdf" | "image" | "heic", string | RegExp] | null> = {
  "/image-resizer": ["Choose images", "image", /first\.png/],
  "/compress-pdf": ["Choose PDF files", "pdf", /layout\.pdf/],
  "/jpg-to-pdf": ["Add images", "image", /first\.png/],
  "/merge-pdf": ["Add PDFs", "pdf", /layout\.pdf/],
  "/qr-code-generator": null,
  "/qr-code-scanner": ["Choose an image", "image", /No (?:readable )?QR code/i],
  "/heic-to-jpg": ["Choose HEIC files", "heic", /layout\.heic/],
};
const UTILITY_ROUTES = new Set<string>(Object.values(UTILITY_TOOLS).map((tool) => tool.route));

test("the site navigation aligns and follows keyboard focus across its breakpoint", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("shotexa.analytics-consent.v1", "rejected"));
  await page.goto("/design-studio");
  const skip = page.getByRole("link", { name: "Skip to content", exact: true });
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const desktop = page.getByRole("navigation", { name: "Main", exact: true });
  const tools = desktop.getByRole("button", { name: "Tools", exact: true });
  for (const width of [1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const items = await desktop.locator(":scope > a, :scope > div > button").evaluateAll(nodes => nodes.map(node => {
      const bounds = node.getBoundingClientRect();
      return { center: bounds.y + bounds.height / 2, height: bounds.height };
    }));
    expect(items).toHaveLength(7);
    expect(items.every(item => item.height >= 44)).toBe(true);
    expect(Math.max(...items.map(item => item.center)) - Math.min(...items.map(item => item.center))).toBeLessThan(1);
  }

  await tools.focus();
  await page.keyboard.press("Enter");
  await expect(tools).toHaveAttribute("aria-expanded", "true");
  const firstLink = page.locator("#site-tools").getByRole("link").first();
  await firstLink.focus();
  await page.keyboard.press("Escape");
  await expect(tools).toBeFocused();
  await expect(page.locator("#site-tools")).toBeHidden();
  await tools.click();
  await desktop.getByRole("link", { name: "Workflows" }).focus();
  await expect(page.locator("#site-tools")).toBeHidden();

  await page.setViewportSize({ width: 320, height: 740 });
  const openMenu = page.getByRole("button", { name: "Open menu", exact: true });
  await expect(desktop).toBeHidden();
  await openMenu.focus();
  await page.keyboard.press("Enter");
  const mobile = page.getByRole("navigation", { name: "Mobile", exact: true });
  await expect(mobile.getByRole("link", { name: "Design Studio", exact: true })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await expect(openMenu).toBeFocused();
  await openMenu.click();
  await mobile.getByRole("link", { name: "Wedding Studio", exact: true }).click();
  await expect(page).toHaveURL(/\/wedding-invitation-maker$/);
  await expect(mobile).toBeHidden();

  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto("/");
  const action = page.locator("header").first().getByRole("button", { name: /Choose screenshots/ });
  await expect(action).toBeVisible();
  const bounds = await action.boundingBox();
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(1008);
});

function audit({ scope: selector, phone }: { scope: string | null; phone: boolean }) {
  const scope = selector ? document.querySelector(selector) : document.body;
  if (!scope) return [];
  const out: string[] = [];
  const vw = window.innerWidth;
  const visible = (el: Element) => {
    if (el.closest(".sr-only")) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none";
  };
  const label = (el: Element) => (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
  const intentional = (el: Element) => { const cs = getComputedStyle(el); return cs.textOverflow === "ellipsis" || cs.webkitLineClamp !== "none"; };

  for (const el of scope.querySelectorAll("button,a,label,[role=radio],[role=tab],[role=switch],summary")) {
    if (!visible(el)) continue;
    const box = el.getBoundingClientRect();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    let spill = false;
    while (!spill && (node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!node.textContent?.trim() || !parent || !visible(parent) || intentional(parent)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.right > box.right + 1.5 || r.left < box.left - 1.5 || r.bottom > box.bottom + 1.5 || r.top < box.top - 1.5) spill = true;
    }
    if (spill) out.push(`text spills out of "${label(el)}"`);
  }
  for (const el of scope.querySelectorAll("div,ul,ol,section,article,nav,li,a,button,p,span,h1,h2,h3,dt,dd,label")) {
    if (!visible(el) || intentional(el) || !/hidden|clip/.test(getComputedStyle(el).overflowX) || el.querySelector("canvas,img,video")) continue;
    if (el.scrollWidth > el.clientWidth + 2 && el.textContent?.trim()) out.push(`content cut off in <${el.tagName.toLowerCase()}> "${label(el)}"`);
  }
  for (const el of scope.querySelectorAll("*")) {
    if (!visible(el) || el.getBoundingClientRect().right <= vw + 1 || (el.parentElement?.getBoundingClientRect().right ?? 0) > vw + 1) continue;
    let p = el.parentElement;
    let contained = false;
    while (p && p !== document.body) {
      if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX) && p.getBoundingClientRect().right <= vw + 1) { contained = true; break; }
      p = p.parentElement;
    }
    if (!contained) out.push(`<${el.tagName.toLowerCase()}> runs past the screen edge: "${label(el)}"`);
  }
  if (phone) for (const el of scope.querySelectorAll("button,a[href],[role=radio],[role=tab],[role=switch],select")) {
    // Inline links in running text and cards opened through a stretched heading button are exempt.
    if (!visible(el) || el.closest("p,dd,h2 button,h3 button") || el.matches("h2 > button, h3 > button")) continue;
    // A switch inside a full-height label row is tapped through the row.
    if (el.matches("[role=switch]") && (el.closest("label")?.getBoundingClientRect().height ?? 0) >= 40) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 40 || r.width < 32) out.push(`small touch target ${Math.round(r.width)}×${Math.round(r.height)} "${label(el)}"`);
  }
  return [...new Set(out)];
}

async function check(page: Page, scope: string | null, phone: boolean) {
  return page.evaluate(audit, { scope, phone });
}

for (const viewport of [{ width: 390, height: 844 }, { width: 1100, height: 800 }]) {
  const phone = viewport.width < 768;
  test.describe(`Layout at ${viewport.width}px`, () => {
    test.use({ viewport, ...(phone ? { hasTouch: true, isMobile: true } : {}) });

    test("pages and tool landings", async ({ page }) => {
      test.setTimeout(300_000);
      for (const route of [...PAGES, ...TOOLS.map(([route]) => route)]) {
        await page.goto(route);
        expect(await check(page, null, phone), route).toEqual([]);
      }
    });

    test("tool workspaces and their settings", async ({ page }) => {
      test.setTimeout(480_000);
      for (const [route, files] of TOOLS) {
        await page.goto(route);
        // Standalone converters accept their source format and expose settings inline.
        // Exercise those controls instead of feeding an image to the global hidden input.
        if (route === "/pdf-to-jpg" || route === "/svg-to-png") {
          if (route === "/pdf-to-jpg") {
            const pdf = await PDFDocument.create(); pdf.addPage([200, 100]);
            await page.getByLabel("PDF file").setInputFiles({ name: "layout.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) });
            await expect(page.getByTestId("pdf-page-grid")).toBeVisible();
          } else {
            await page.getByLabel("SVG file").setInputFiles({ name: "layout.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60"><rect width="100" height="60" fill="blue"/></svg>') });
            await expect(page.getByAltText("Sanitized SVG preview")).toBeVisible();
          }
          await expect(page.getByRole("button", { name: "Convert", exact: true })).toBeEnabled();
          expect(await check(page, null, phone), `${route} converter`).toEqual([]);
          continue;
        }
        if (UTILITY_ROUTES.has(route)) {
          expect(Object.keys(UTILITY_SOURCES), `${route} needs a layout source`).toContain(route);
          const source = UTILITY_SOURCES[route];
          if (source) {
            const [label, kind, handled] = source;
            const pdf = await PDFDocument.create(); pdf.addPage([200, 100]);
            await page.getByLabel(label, { exact: true }).setInputFiles(kind === "heic" ? HEIC : kind === "image" ? ONE : { name: "layout.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) });
            await expect(page.getByRole("main").getByText(handled).first()).toBeVisible();
          }
          // Settings are inline, so open every optional group before measuring.
          await page.getByRole("main").locator("details").evaluateAll((groups) => { for (const group of groups) (group as HTMLDetailsElement).open = true; });
          expect(await check(page, null, phone), `${route} utility`).toEqual([]);
          continue;
        }
        await page.getByTestId("file-input").setInputFiles([...files]);
        await expect(page.getByTestId("workspace-drop-zone")).toBeVisible({ timeout: 30_000 });
        await page.waitForTimeout(1500);
        expect(await check(page, null, phone), `${route} workspace`).toEqual([]);
        if (phone) {
          await page.getByTestId("mobile-inspector-trigger").click();
          await expect(page.getByRole("dialog")).toBeVisible();
          await page.waitForTimeout(500);
          expect(await check(page, "[role=dialog]", phone), `${route} settings`).toEqual([]);
          await page.keyboard.press("Escape");
        }
      }
    });
  });
}

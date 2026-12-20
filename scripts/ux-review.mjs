import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const [base = "http://127.0.0.1:3272", output = "tmp/ux-review/candidate", widthList] = process.argv.slice(2);
const axePath = process.env.SHOTEXA_AXE_PATH;
const selectedPaths = process.env.SHOTEXA_UX_ROUTES?.split(",");
const widths = widthList?.split(",").map(Number) ?? [320, 375, 390, 768, 1024, 1280, 1366, 1440, 1920];
const destination = resolve(output);
await mkdir(destination, { recursive: true });
const browser = await chromium.launch();
const rows = [];

async function saveReport() {
  await writeFile(resolve(destination, "routes.json"), JSON.stringify({ base, widths, rows }, null, 2));
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const sitemap = await context.request.get(new URL("/sitemap.xml", base).href);
  if (!sitemap.ok()) throw new Error(`Sitemap returned ${sitemap.status()}`);
  const paths = [...new Set(Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url).pathname))]
    .filter(path => !selectedPaths || selectedPaths.includes(path));
  if (!paths.length) throw new Error("No sitemap routes found");
  const page = await context.newPage();
  let pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(base, { waitUntil: "load" });
  const consent = page.getByRole("button", { name: "Reject Google Analytics", exact: true });
  if (await consent.waitFor({ timeout: 6000 }).then(() => true, () => false)) {
    await page.screenshot({ path: resolve(destination, "first-visit-consent.png") });
    await consent.click();
  }
  await context.addInitScript(() => localStorage.setItem("shotexa.analytics-consent.v1", "rejected"));

  for (const path of paths) {
    const slug = path === "/" ? "home" : path.slice(1).replaceAll("/", "--");
    pageErrors = [];
    const row = { path, widths: [], pageErrors };
    rows.push(row);
    try {
      await page.setViewportSize({ width: widths[0], height: 900 });
      const response = await page.goto(new URL(path, base).href, { waitUntil: "load", timeout: 25000 });
      row.status = response?.status();
      await page.waitForFunction(() => getComputedStyle(document.body).getPropertyValue("--ink").trim().length > 0, undefined, { timeout: 6000 });
      Object.assign(row, await page.evaluate(() => ({
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content,
        canonical: document.querySelector('link[rel="canonical"]')?.href,
        robots: document.querySelector('meta[name="robots"]')?.content,
        h1: [...document.querySelectorAll("h1")].map(node => node.textContent),
        structuredData: [...document.querySelectorAll('script[type="application/ld+json"]')].map(node => JSON.parse(node.textContent)),
        domContentLoadedMs: Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd),
        documentBytes: performance.getEntriesByType("navigation")[0].encodedBodySize,
      })));
      for (const width of widths) {
        await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
        const layout = await page.evaluate(async () => {
          await document.fonts.ready;
          const viewport = document.documentElement.clientWidth;
          const mainNav = document.querySelector('nav[aria-label="Main"]');
          const centers = [...(mainNav?.querySelectorAll(':scope > a, :scope > button, :scope > div > button') ?? [])]
            .map(node => node.getBoundingClientRect()).filter(rect => rect.width).map(rect => Math.round(rect.top + rect.height / 2));
          const clipped = [...document.querySelectorAll('header a, header button, main a, main button, main input, main select, main h1, main h2')]
            .filter(node => {
              const rect = node.getBoundingClientRect();
              if (rect.width <= 1 || (rect.left >= -1 && rect.right <= viewport + 1)) return false;
              for (let parent = node.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
                const bounds = parent.getBoundingClientRect();
                if (bounds.left >= -1 && bounds.right <= viewport + 1 && /auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowX)) return false;
              }
              return true;
            }).slice(0, 10).map(node => node.textContent?.trim().slice(0, 90) || node.getAttribute("aria-label"));
          return {
            viewport,
            overflow: document.documentElement.scrollWidth - viewport,
            headerCenterSpread: centers.length ? Math.max(...centers) - Math.min(...centers) : null,
            clipped,
          };
        });
        const screenshot = `${slug}-${width}.png`;
        await page.screenshot({ path: resolve(destination, screenshot), timeout: 12000 });
        row.widths.push({ width, screenshot, ...layout });
      }

      if (axePath) {
        await page.addScriptTag({ path: resolve(axePath) });
        row.accessibility = [];
        for (const width of [390, 1440].filter(width => widths.includes(width))) {
          await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
          const result = await page.evaluate(async () => {
            const report = await window.axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] });
            return {
              violations: report.violations.map(({ id, impact, nodes }) => ({ id, impact, elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) })),
              incomplete: report.incomplete.map(({ id, nodes }) => ({ id, count: nodes.length })),
            };
          });
          row.accessibility.push({ width, ...result });
        }
      }

      if (path === "/") {
        await page.setViewportSize({ width: 1440, height: 900 });
        const tools = page.getByRole("navigation", { name: "Main", exact: true }).getByRole("button", { name: "Tools", exact: true });
        await tools.click({ timeout: 6000 });
        await page.screenshot({ path: resolve(destination, "home-tools-menu.png") });
      }
    } catch (error) {
      row.error = String(error);
      console.error(path, row.error);
    }
    await saveReport();
    console.log(`${row.status ?? "error"} ${path} ${row.widths.length}/${widths.length}`);
  }
} finally {
  await browser.close();
}

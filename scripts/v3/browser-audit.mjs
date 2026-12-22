import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const [baseline, candidate, output = "tmp/v3/browser-audit.json"] = process.argv.slice(2);
if (!baseline || !candidate) throw new Error("Pass baseline and candidate URLs.");
const axeScript = await readFile(require.resolve("axe-core/axe.min.js"), "utf8");
const routes = ["/", "/tools", "/compress-screenshot"];
const utilities = ["/image-resizer", "/compress-pdf", "/jpg-to-pdf", "/merge-pdf", "/qr-code-generator", "/qr-code-scanner", "/heic-to-jpg"];
const browser = await chromium.launch();
const results = { browser: browser.version(), testedAt: new Date().toISOString(), metrics: [], accessibility: [], links: [] };

try {
  for (const route of routes) {
    for (const width of [390, 1440]) {
      for (let repeat = 0; repeat < 3; repeat++) {
        for (const [label, url] of [["baseline", baseline], ["candidate", candidate]]) {
          const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
          try {
            await context.route("**/*", route => new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
            await context.addInitScript(() => {
              const measurements = { lcp: null, cls: 0, inp: null, observedInteractions: 0 };
              window.__shotexaVitals = measurements;
              localStorage.setItem("shotexa.analytics-consent.v1", "rejected");
              localStorage.setItem("shotexa.vercel-analytics-opt-out.v1", "true");
              new PerformanceObserver(list => {
                for (const entry of list.getEntries()) measurements.lcp = entry.startTime;
              }).observe({ type: "largest-contentful-paint", buffered: true });
              let firstShift = 0, previousShift = 0, sessionTotal = 0;
              new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                  if (entry.hadRecentInput) continue;
                  if (entry.startTime - previousShift >= 1000 || entry.startTime - firstShift >= 5000) {
                    firstShift = entry.startTime;
                    sessionTotal = 0;
                  }
                  previousShift = entry.startTime;
                  sessionTotal += entry.value;
                  measurements.cls = Math.max(measurements.cls, sessionTotal);
                }
              }).observe({ type: "layout-shift", buffered: true });
              const interactions = new Set();
              new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                  if (!entry.interactionId) continue;
                  interactions.add(entry.interactionId);
                  measurements.inp = Math.max(measurements.inp ?? 0, entry.duration);
                }
                measurements.observedInteractions = interactions.size;
              }).observe({ type: "event", durationThreshold: 16, buffered: true });
            });
            const page = await context.newPage();
            const transferred = [];
            page.on("response", async response => {
              if (!response.url().endsWith(".js")) return;
              const size = await response.request().sizes().catch(() => null);
              if (size) transferred.push(size.responseBodySize);
            });
            await page.goto(url + route, { waitUntil: "networkidle" });
            const nav = width === 390 ? page.getByRole("button", { name: "Open menu" }) : page.getByRole("button", { name: "Tools", exact: true });
            await nav.click();
            await page.keyboard.press("Escape");
            await page.waitForTimeout(300);
            const sampled = await page.evaluate(() => ({
              metrics: window.__shotexaVitals,
              domContentLoaded: performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd,
              javascriptDecoded: performance.getEntriesByType("resource").filter(resource => resource.name.endsWith(".js")).reduce((sum, resource) => sum + resource.decodedBodySize, 0),
            }));
            results.metrics.push({ label, route, width, repeat, ...sampled, javascriptTransferred: transferred.reduce((a, b) => a + b, 0) });
          } finally { await context.close(); }
        }
      }
    }
  }

  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    for (const route of utilities) {
      await page.goto(candidate + route, { waitUntil: "networkidle" });
      await page.addScriptTag({ content: axeScript });
      const audit = await page.evaluate(async () => {
        const output = await window.axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } });
        return { passes: output.passes.length, violations: output.violations.map(violation => ({ id: violation.id, impact: violation.impact, nodes: violation.nodes.map(node => node.target) })) };
      });
      results.accessibility.push({ route, ...audit });
    }
    const xml = await (await context.request.get(candidate + "/sitemap.xml")).text();
    const anchors = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
    for (const path of anchors) {
      const response = await context.request.get(candidate + path, { maxRedirects: 0 });
      results.links.push({ path, status: response.status() });
    }
  } finally { await context.close(); }
} finally {
  await browser.close();
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(results, null, 2) + "\n");
}

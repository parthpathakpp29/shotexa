import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";

const origin = new URL(process.env.DESIGN_STUDIO_URL ?? "http://127.0.0.1:3274");
if (!["localhost", "127.0.0.1"].includes(origin.hostname)) throw new Error("Use a local Shotexa preview.");
const studio = resolve("public/design-studio");
const evidence = resolve(process.env.DESIGN_STUDIO_EVIDENCE ?? "test-results/design-studio-review");
const collections = [{
  route: "/christmas-card-maker",
  title: ["Christmas", "Card Maker"],
  background: "#16382d",
  designs: [
    ["emerald-christmas", "Emerald Christmas"], ["winter-wonderland", "Winter Wonderland"],
    ["christmas-memories", "Christmas Memories"], ["nordic-christmas", "Nordic Christmas"],
    ["christmas-magic", "Christmas Magic", true], ["classic-christmas", "Classic Christmas", true],
  ],
}, {
  route: "/new-year-card-maker",
  title: ["New Year", "Card Maker"],
  background: "#2f2534",
  designs: [
    ["midnight-2027", "Midnight 2027"], ["golden-celebration", "Golden Celebration"],
    ["new-years-eve-party", "New Year’s Eve Party"], ["corporate-new-year", "Corporate New Year"],
    ["fireworks-celebration", "Fireworks Celebration", true], ["new-year-memories", "New Year Memories", true],
  ],
}];
const hub = { route: "/design-studio", title: ["Shotexa", "Design Studio"], background: "#203d34" };
const pagesOnly = process.argv.includes("--pages-only");
const additionsOnly = process.argv.includes("--new-templates");
const proofsOnly = process.argv.includes("--proofs-only");

const browser = await chromium.launch();
try {
  await mkdir(resolve(studio, "previews"), { recursive: true });
  await mkdir(resolve(studio, "social"), { recursive: true });
  await mkdir(evidence, { recursive: true });
  const desktop = { viewport: { width: 1440, height: 1030 }, acceptDownloads: true };
  const cards = new Map();
  if (!pagesOnly) {
    for (const collection of collections) {
      for (const [id, name, addition] of collection.designs) {
        if (additionsOnly && !addition) continue;
        const page = await browser.newPage(desktop);
        page.setDefaultTimeout(60000);
        await page.goto(new URL(collection.route, origin).href, { timeout: 150000 });
        await page.getByRole("button", { name: "Edit " + name, exact: true }).click();
        if (id === "christmas-memories" || id === "new-year-memories") {
          await page.getByRole("button", { name: "Use optional demo photos" }).click();
          await page.getByText("Optional demo photo", { exact: true }).waitFor();
        }
        const button = page.getByRole("button", { name: "Download PNG", exact: true });
        try {
          await expect(button).toBeEnabled({ timeout: 30000 });
          const [download] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), button.click()]);
          const output = resolve(evidence, id + ".png");
          await download.saveAs(output);
          const canvas = page.getByTestId("wedding-preview");
          await canvas.screenshot({ path: resolve(evidence, id + "-preview.png") });
          const meta = await sharp(output).metadata();
          if (meta.width !== 1500 || meta.height !== 2100 || meta.format !== "png") throw new Error("Unexpected output " + id);
          cards.set(id, output);
          console.log(id + " · " + meta.width + " × " + meta.height);
        } catch (error) {
          const alert = await page.getByRole("alert").allTextContents();
          throw new Error(id + " · " + alert.join(" ") + " · " + error.message, { cause: error });
        } finally {
          await page.close();
        }
      }
    }
    for (const [id, output] of cards) {
      const thumbnail = resolve(studio, "previews", id + ".webp");
      await sharp(output).resize(480).webp({ quality: 85 }).toFile(thumbnail);
    }

    function socialBackdrop({ background, title }) {
      return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
        <rect width="1200" height="630" fill="${background}"/>
        <rect x="27" y="27" width="1146" height="576" fill="none" stroke="#bf9d68" stroke-opacity=".72"/>
        <rect x="38" y="38" width="1124" height="554" fill="none" stroke="#bf9d68" stroke-opacity=".26"/>
        <text x="87" y="200" fill="#ebc995" font-family="sans-serif" font-size="18" letter-spacing="5">SHOTEXA DESIGN STUDIO</text>
        <text x="84" y="302" fill="#fff1d9" font-family="Georgia, serif" font-size="78">${title[0]}</text>
        <text x="84" y="390" fill="#fff1d9" font-family="Georgia, serif" font-size="78">${title[1]}</text>
        <path d="M88 435h88l8-7 8 7-8 7-8-7h99" fill="none" stroke="#ebc995"/>
        </svg>`);
    }

    const socialLayouts = [
      [hub, ["christmas-memories", "emerald-christmas", "golden-celebration"]],
      [collections[0], ["winter-wonderland", "emerald-christmas", "christmas-memories"]],
      [collections[1], ["golden-celebration", "midnight-2027", "new-years-eve-party"]],
    ];
    for (const [collection, ids] of additionsOnly ? [] : socialLayouts) {
      const layers = [];
      for (const [index, left, top, rotation] of [[0, 588, 117, -12], [2, 904, 127, 11], [1, 746, 105, -3]]) {
        const input = await sharp(cards.get(ids[index])).resize(230)
          .rotate(rotation, { background: "#00000000" }).png().toBuffer();
        layers.push({ input, left, top });
      }
      await sharp(socialBackdrop(collection)).composite(layers).jpeg({ quality: 89 }).toFile(resolve(studio, "social", collection.route.slice(1) + ".jpg"));
    }

    const contactCards = await Promise.all([...cards.values()].map(async (card, index) => ({
      input: await sharp(card).resize(311, 435).png().toBuffer(),
      left: 32 + index % 4 * 334,
      top: 32 + Math.floor(index / 4) * 459,
    })));
    const sheetHeight = 64 + Math.ceil(cards.size / 4) * 459 - 24;
    await sharp({ create: { width: 1389, height: sheetHeight, channels: 3, background: "#eee6da" } })
      .composite(contactCards).webp({ quality: 92 }).toFile(resolve(evidence, additionsOnly ? "four-new-designs.webp" : "all-designs.webp"));
  }

  const sites = [];
  for (const { route } of proofsOnly ? [] : [hub, ...collections]) {
    const page = await browser.newPage(desktop);
    await page.goto(new URL(route, origin).href, { timeout: 150000 });
    await page.locator("main img").evaluateAll(images => Promise.all(images.map(async image => {
      image.loading = "eager";
      await image.decode();
    })));
    await page.screenshot({ fullPage: true, path: resolve(evidence, route.slice(1) + "-desktop.png"), animations: "disabled" });
    await page.close();
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 1, hasTouch: true });
    await mobile.goto(new URL(route, origin).href, { timeout: 150000 });
    await mobile.locator("main img").evaluateAll(images => Promise.all(images.map(async image => {
      image.loading = "eager";
      await image.decode();
    })));
    await mobile.screenshot({ fullPage: true, path: resolve(evidence, route.slice(1) + "-mobile.png"), animations: "disabled" });
    await mobile.close();
    sites.push(route);
  }
  await writeFile(resolve(evidence, pagesOnly ? "landing-capture.json" : "capture.json"), JSON.stringify({ origin: origin.origin, cards: [...cards.keys()], pages: sites }, null, 2) + "\n");
} finally {
  await browser.close();
}

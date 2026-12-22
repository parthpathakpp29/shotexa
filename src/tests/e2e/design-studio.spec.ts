import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

const collections = [
  {
    route: "/christmas-card-maker",
    designs: ["Emerald Christmas", "Winter Wonderland", "Christmas Memories", "Nordic Christmas", "Christmas Magic", "Classic Christmas"],
  },
  {
    route: "/new-year-card-maker",
    designs: ["Midnight 2027", "Golden Celebration", "New Year’s Eve Party", "Corporate New Year", "Fireworks Celebration", "New Year Memories"],
  },
];

function ready(page: Page, format = "PNG") {
  return expect(page.getByRole("button", { name: "Download " + format, exact: true })).toBeEnabled({ timeout: 20000 });
}

function preview(page: Page) {
  return page.getByTestId("wedding-preview").evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
}

for (const { route, designs } of collections) {
  test(route + " renders all " + designs.length + " templates in English and Hindi", async ({ page }) => {
    for (const name of designs) {
      await page.goto(route);
      await page.getByRole("button", { name: "Edit " + name, exact: true }).click();
      await ready(page);
      const english = await preview(page);
      await page.getByLabel("Sample language").selectOption("hi");
      await page.getByRole("button", { name: "Use Hindi sample wording" }).click();
      await ready(page);
      expect(await preview(page)).not.toBe(english);
      const greeting = page.locator("#wedding-details").getByLabel("Greeting");
      await expect(greeting).toHaveValue(/[\u0900-\u097f]/);
      await greeting.fill("आपको ढेरों शुभकामनाएँ");
      await ready(page);
      await expect(page.getByTestId("wedding-preview")).toHaveAccessibleName(/आपको ढेरों शुभकामनाएँ/);
      if (route === "/new-year-card-maker") {
        const before = await preview(page);
        await page.getByLabel("Year", { exact: true }).fill("2031");
        await ready(page);
        expect(await preview(page)).not.toBe(before);
      }
    }
  });
}

test("mobile photo and business logo edits stay local and export valid files", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: { url: string; method: string }[] = [];
  page.on("request", request => requests.push({ url: request.url(), method: request.method() }));
  await page.goto(collections[0].route);
  await page.getByRole("button", { name: "Edit Christmas Memories", exact: true }).click();
  await ready(page);
  const before = await preview(page);
  const photo = await readFile("public/design-studio/art/family-demo.webp");
  await page.getByLabel("Family photo", { exact: true }).setInputFiles({ name: "local-family.webp", mimeType: "image/webp", buffer: photo });
  await expect(page.getByText("local-family.webp", { exact: true })).toBeVisible();
  await ready(page);
  const uncropped = await preview(page);
  expect(uncropped).not.toBe(before);
  await page.getByLabel("Family photo zoom", { exact: true }).fill("1.5");
  await page.getByLabel("Family photo horizontal position", { exact: true }).fill("15");
  await ready(page);
  expect(await preview(page)).not.toBe(uncropped);
  await page.getByLabel("Font style").selectOption("sans");
  await page.getByLabel("Text colour").fill("#ffefc8");
  await ready(page);
  await page.getByLabel("Design size").selectOption("story");
  await ready(page);
  const png = await save(page, testInfo.outputPath("family.png"), "PNG");
  expect(await sharp(png).metadata()).toMatchObject({ format: "png", width: 1080, height: 1920 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("mobile-editor.png"), fullPage: true });

  await page.goto(collections[1].route);
  await page.getByRole("button", { name: "Edit Corporate New Year", exact: true }).click();
  await ready(page);
  const noLogo = await preview(page);
  const logo = await sharp({
    create: { width: 200, height: 60, channels: 4, background: { r: 255, g: 230, b: 130, alpha: 0.85 } },
  }).png().toBuffer();
  await page.getByLabel("Business logo", { exact: true }).setInputFiles({ name: "local-logo.png", mimeType: "image/png", buffer: logo });
  await expect(page.getByText("local-logo.png", { exact: true })).toBeVisible();
  await page.getByLabel("Company name", { exact: true }).fill("Studio Test");
  await page.getByLabel("Company details", { exact: true }).fill("Mumbai");
  await ready(page);
  expect(await preview(page)).not.toBe(noLogo);
  await page.getByLabel("File format").selectOption("jpg");
  const jpg = await save(page, testInfo.outputPath("corporate.jpg"), "JPG");
  expect(await sharp(jpg).metadata()).toMatchObject({ format: "jpeg", width: 1500, height: 2100 });
  await page.getByLabel("File format").selectOption("pdf");
  const pdf = await PDFDocument.load(await readFile(await save(page, testInfo.outputPath("corporate.pdf"), "PDF")));
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(360, 1);
  expect(pdf.getPage(0).getHeight()).toBeCloseTo(504, 1);
  const origin = new URL(page.url()).origin;
  expect(requests.filter(r => !r.url.startsWith(origin + "/") && !r.url.startsWith("blob:"))).toEqual([]);
  expect(requests.filter(r => r.method !== "GET" || /local-family|local-logo/.test(r.url))).toEqual([]);
});

test("New Year Memories edits and restores a local crop and exports the personalized card", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const artworkRequests: string[] = [];
  const writeRequests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/design-studio/art/")) artworkRequests.push(new URL(request.url()).pathname);
    if (request.method() !== "GET") writeRequests.push(request.url());
  });
  await page.goto(collections[1].route);
  expect(artworkRequests).toEqual([]);
  await page.getByRole("button", { name: "Edit New Year Memories", exact: true }).click();
  await ready(page);
  expect(artworkRequests).toEqual(["/design-studio/art/new-year-memories.webp"]);
  const noPhoto = await preview(page);
  const photo = await readFile("public/design-studio/art/new-year-memories-demo.webp");
  await page.getByLabel("Celebration photo", { exact: true }).setInputFiles({
    name: "my-celebration.webp", mimeType: "image/webp", buffer: photo,
  });
  await expect(page.getByText("my-celebration.webp", { exact: true })).toBeVisible();
  await ready(page);
  const uncropped = await preview(page);
  expect(uncropped).not.toBe(noPhoto);
  await page.getByLabel("Celebration photo zoom", { exact: true }).fill("1.7");
  await page.getByLabel("Celebration photo horizontal position", { exact: true }).fill("27");
  await page.getByLabel("Celebration photo vertical position", { exact: true }).fill("64");
  await ready(page);
  expect(await preview(page)).not.toBe(uncropped);
  await page.getByRole("button", { name: "Reset celebration photo crop", exact: true }).click();
  await ready(page);
  expect(await preview(page)).toBe(uncropped);
  await page.getByLabel("Message", { exact: true }).fill("To more moments like this.");
  await page.getByLabel("Year", { exact: true }).fill("2032");
  await expect(page.getByTestId("wedding-preview")).toHaveAccessibleName(/2032/);
  await page.getByLabel("Design size").selectOption("feed");
  const png = await save(page, testInfo.outputPath("memories.png"), "PNG");
  expect(await sharp(png).metadata()).toMatchObject({ format: "png", width: 1080, height: 1350 });
  await page.getByLabel("File format").selectOption("jpg");
  const jpg = await save(page, testInfo.outputPath("memories.jpg"), "JPG");
  expect(await sharp(jpg).metadata()).toMatchObject({ format: "jpeg", width: 1080, height: 1350 });
  await page.getByLabel("File format").selectOption("pdf");
  const pdf = await PDFDocument.load(await readFile(await save(page, testInfo.outputPath("memories.pdf"), "PDF")));
  expect(pdf.getPageCount()).toBe(1);
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(259.2, 1);
  expect(pdf.getPage(0).getHeight()).toBeCloseTo(324, 1);
  await page.getByRole("button", { name: "Remove celebration photo", exact: true }).click();
  await ready(page, "PDF");
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("To more moments like this.");
  await expect(page.getByLabel("Year", { exact: true })).toHaveValue("2032");
  expect(writeRequests).toEqual([]);
  expect(artworkRequests).toEqual(["/design-studio/art/new-year-memories.webp"]);
});

async function save(page: Page, output: string, format: string) {
  await ready(page, format);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download " + format, exact: true }).click(),
  ]);
  await download.saveAs(output);
  return output;
}

test("landing pages serve canonical SSR content, social images, and lightweight previews", async ({ page, request }) => {
  const routes = ["/design-studio", ...collections.map(collection => collection.route)];
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml.match(/<loc>/g)).toHaveLength(60);
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const socialImages = new Set<string>();
  for (const route of routes) {
    expect(xml).toContain("https://shotexa.com" + route + "</loc>");
    const initial: string[] = [];
    const collect = (entry: { url(): string }) => { initial.push(entry.url()); };
    page.on("request", collect);
    await page.goto(route);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("main").getByRole("heading", { name: "Frequently asked questions" })).toBeVisible();
    await expect(page.locator("head link[rel=canonical]")).toHaveAttribute("href", "https://shotexa.com" + route);
    titles.add(await page.title());
    descriptions.add(await page.locator('head meta[name="description"]').getAttribute("content") ?? "");
    const og = await page.locator('head meta[property="og:image"]').getAttribute("content");
    await expect(page.locator('head meta[name="twitter:image"]')).toHaveAttribute("content", og!);
    const image = await request.get(new URL(og!).pathname);
    expect(image.ok()).toBe(true);
    expect(await sharp(await image.body()).metadata()).toMatchObject({ width: 1200, height: 630, format: "jpeg" });
    socialImages.add(og!);
    const rawSchema = await page.locator('script[type="application/ld+json"]').first().textContent();
    const { "@graph": graph } = JSON.parse(rawSchema!);
    expect(graph.some((item: { "@type": string }) => item["@type"] === "FAQPage")).toBe(true);
    expect(graph.some((item: { "@type": string }) => item["@type"] === (route === "/design-studio" ? "CollectionPage" : "WebApplication"))).toBe(true);
    expect(initial.filter(url => /design-studio\/art\/|\/(Hind-Regular|Anton-Regular)\.woff2/.test(url))).toEqual([]);
    expect(await page.evaluate(() => Array.from(document.fonts).some(font => font.family.startsWith("Wedding")))).toBe(false);
    expect(await page.getByTestId("wedding-preview").count()).toBe(0);
    page.off("request", collect);
  }
  expect(titles.size).toBe(3);
  expect(descriptions.size).toBe(3);
  expect(socialImages.size).toBe(3);

  await page.setViewportSize({ width: 320, height: 740 });
  for (const { route, designs } of collections) {
    const response = await request.get(route);
    const html = await response.text();
    for (const design of designs) expect(html).toContain(design);
    await page.goto(route);
    const gallery = page.locator("#designs");
    await expect(gallery.getByRole("button", { name: /^Edit / })).toHaveCount(designs.length);
    const thumbnails = await gallery.locator("img").evaluateAll(images =>
      images.map(image => (image as HTMLImageElement).getAttribute("src")),
    );
    expect(thumbnails).toHaveLength(designs.length);
    for (const thumbnail of thumbnails) {
      const image = await request.get(thumbnail!);
      expect(image.ok()).toBe(true);
      const body = await image.body();
      expect(body.length).toBeLessThan(95_000);
      expect(await sharp(body).metadata()).toMatchObject({ width: 480, height: 672, format: "webp" });
    }
    const arrowsInsideCards = await gallery.getByRole("button", { name: /^Edit / }).evaluateAll(buttons =>
      buttons.every(button => {
        const arrow = button.querySelector("svg");
        return arrow && arrow.getBoundingClientRect().right <= button.getBoundingClientRect().right;
      }),
    );
    expect(arrowsInsideCards).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

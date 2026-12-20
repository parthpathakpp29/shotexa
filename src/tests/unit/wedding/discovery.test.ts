import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { WEDDING_PAGES } from "@/config/wedding";
import { OCCASIONS, WEDDING_TEMPLATES } from "@/core/wedding/catalog";
import { featuredWeddingTemplate, orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import assets from "../../../../docs/wedding-studio/ui-review/preview-assets.json";

describe("Wedding Studio discovery", () => {
  it("features five approved designs and keeps all 60 in the catalog", () => {
    const before = WEDDING_TEMPLATES.map(template => template.id);
    const ordered = orderWeddingTemplates(WEDDING_TEMPLATES).map(template => template.id);

    expect(ordered.slice(0, 5)).toEqual(["royal-palace", "emerald-garden", "citrus-sunshine", "editorial-romance", "pichwai-heritage"]);
    expect(ordered).toHaveLength(60);
    expect(new Set(ordered)).toEqual(new Set(before));
    expect(WEDDING_TEMPLATES.map(template => template.id)).toEqual(before);
  });

  it("opens an existing starter when available and otherwise opens the first featured design", () => {
    for (const occasion of OCCASIONS) {
      const ordered = orderWeddingTemplates(WEDDING_TEMPLATES.filter(template => template.occasion === occasion));
      expect(featuredWeddingTemplate(occasion)).toEqual(ordered.find(template => !template.edition) ?? ordered[0]);
    }
    expect(featuredWeddingTemplate("Wedding").id).toBe("rajwada-courtyard");
    expect(featuredWeddingTemplate("Mehndi").id).toBe("rangrez");
    expect(featuredWeddingTemplate("Haldi").id).toBe("haldi-party");
    expect(featuredWeddingTemplate("Engagement & Roka").id).toBe("royal-roka");
    expect(featuredWeddingTemplate("Wedding Itinerary").id).toBe("the-wedding-weekend");
  });

  it("retains original preview hashes and serves lightweight WebP previews for all 60 designs", async () => {
    expect(assets).toHaveLength(28);
    for (const entry of assets) {
      expect([entry.width, entry.height]).toEqual([800, 1120]);
      const preview = readFileSync("public" + weddingPreviewPath(entry.id));
      expect(createHash("sha256").update(preview).digest("hex")).toBe(entry.sha256);
    }
    expect(new Set(assets.filter(entry => entry.sample !== "No photograph").map(entry => entry.sample)).size).toBeGreaterThan(4);

    for (const template of WEDDING_TEMPLATES) {
      const preview = readFileSync("public" + weddingPreviewPath(template.id));
      const { format, width, height } = await sharp(preview).metadata();
      expect(format, template.id).toBe("webp");
      expect(width, template.id).toBeGreaterThanOrEqual(400);
      expect(height / width, template.id).toBeCloseTo(1.4, 2);
      expect(preview.byteLength, template.id).toBeLessThan(250_000);
    }
  });

  it("describes photo layouts accurately and keeps distinct wedding SEO metadata", () => {
    expect(WEDDING_PAGES).toHaveLength(10);
    expect(new Set(WEDDING_PAGES.map(page => page.title)).size).toBe(10);
    expect(new Set(WEDDING_PAGES.map(page => page.description)).size).toBe(10);
    expect(WEDDING_PAGES.find(page => page.occasion === "Haldi")?.faqs.map(faq => faq.a).join(" ")).toContain("Haldi Party");
    expect(WEDDING_PAGES.find(page => page.occasion === "Mehndi")?.faqs.map(faq => faq.a).join(" ")).toContain("rectangular");
  });
});

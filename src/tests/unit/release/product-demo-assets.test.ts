import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const folder = join(process.cwd(), "public/product");

describe("homepage product demo assets", () => {
  it("ships only the replacement recording, without the earlier desktop capture", () => {
    expect(readdirSync(folder).sort()).toEqual(["shotexa-tour-poster.webp", "shotexa-tour.mp4"]);
  });

  it("stays small and starts playing before it has fully downloaded", () => {
    expect(statSync(join(folder, "shotexa-tour.mp4")).size).toBeLessThan(1_500_000);
    expect(statSync(join(folder, "shotexa-tour-poster.webp")).size).toBeLessThan(100_000);
    const video = readFileSync(join(folder, "shotexa-tour.mp4"));
    expect(video.indexOf("moov")).toBeLessThan(video.indexOf("mdat"));
  });

  it("carries no file path, host or author metadata", () => {
    for (const name of readdirSync(folder)) {
      // Readable runs only: compressed picture data can contain any three bytes by chance.
      const text = readFileSync(join(folder, name)).toString("latin1").match(/[\x20-\x7e]{10,}/g)?.join("\n") ?? "";
      expect(/localhost|[A-Z]:\\|\/Users\/|Exif|<x:xmpmeta/.exec(text)?.[0]).toBeUndefined();
    }
  });

  it("is what the homepage asks for", () => {
    const source = readFileSync(join(process.cwd(), "src/components/home/product-demo.tsx"), "utf8");
    const paths = [...source.matchAll(/"(\/product\/[^"]+)"/g)].map((match) => match[1]);
    expect(paths).toHaveLength(2);
    for (const path of paths) expect(existsSync(join(process.cwd(), "public", path))).toBe(true);
  });
});

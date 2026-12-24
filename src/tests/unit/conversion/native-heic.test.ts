import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { inspectHeic } from "@/core/conversion/native-heic";
import { assertRasterSize } from "@/core/conversion/raster";
import { buildHeic, DISPLAY_P3, IPHONE_24MP, type HeicLayout } from "../../helpers/heic-builder";

const inspect = (layout: HeicLayout) => inspectHeic(buildHeic(layout).buffer);
const photo: HeicLayout = { width: 3024, height: 4032, color: DISPLAY_P3, tiles: 48 };

describe("HEIC container checks", () => {
  it("accepts the Display P3 layouts that iPhones write", () => {
    expect(inspect(photo)).toEqual({ wide: true });
    expect(inspect({ ...photo, color: { nclx: [12, 1, 6] } })).toEqual({ wide: true });
    expect(inspect({ ...photo, color: { nclx: [12, 13, 6] } })).toEqual({ wide: true });
  });

  it("accepts the structure of a genuine iPhone 11 Pro photo", async () => {
    // Container boxes only: the picture and its Exif data were removed.
    const bytes = await readFile("src/tests/fixtures/conversion/iphone-11-pro-structure.heic");
    expect(inspectHeic(Uint8Array.from(bytes).buffer)).toEqual({ wide: true });
  });

  it("judges the main photo, not its HDR and depth companions", () => {
    expect(inspect(IPHONE_24MP)).toEqual({ wide: true });
    expect(inspect({ ...IPHONE_24MP, brands: ["mif1", "MiHB", "MiHA", "heix", "MiHE", "MiPr", "heic", "miaf", "tmap"] })).toEqual({ wide: true });
  });

  it("keeps sRGB photos on the standard path", async () => {
    expect(inspect({ ...photo, color: { nclx: [1, 13, 6] } })).toEqual({ wide: false });
    expect(inspect({ ...photo, color: undefined })).toEqual({ wide: false });
    for (const name of ["basic-8bit-srgb", "orientation-6"]) {
      const bytes = await readFile(`src/tests/fixtures/conversion/${name}.heic`);
      expect(inspectHeic(Uint8Array.from(bytes).buffer)).toEqual({ wide: false });
    }
  });

  it("refuses a main photo that is HDR, high bit depth or in an unknown colour space", () => {
    expect(() => inspect({ ...photo, color: { nclx: [12, 16, 6] } })).toThrow(/HDR/);
    expect(() => inspect({ ...photo, color: { nclx: [9, 18, 9] } })).toThrow(/HDR/);
    expect(() => inspect({ ...photo, bits: 10 })).toThrow(/HDR/);
    expect(() => inspect({ ...photo, color: { nclx: [9, 1, 9] } })).toThrow(/colou?r/i);
    expect(() => inspect({ ...photo, color: { icc: "CMYK" } })).toThrow(/colou?r/i);
  });

  it("refuses sequences, other codecs and damaged files", () => {
    expect(() => inspect({ ...photo, sequence: true })).toThrow(/sequence/i);
    expect(() => inspect({ ...photo, brands: ["hevc", "heic"] })).toThrow(/sequence/i);
    expect(() => inspect({ ...photo, brands: ["avif"] })).toThrow(/codec/i);
    const whole = buildHeic(photo);
    // Every truncation must end in a controlled message, never a raw browser error.
    for (let length = 0; length < whole.length - 40; length += 37) {
      expect(() => inspectHeic(whole.slice(0, length).buffer)).toThrow(/HEIC|HEIF/);
    }
  });

  it("allows 24 MP photos and explains the limit for larger ones", () => {
    expect(inspect({ ...photo, width: 5712, height: 4284 })).toEqual({ wide: true });
    expect(() => inspect({ ...photo, width: 8064, height: 6048 })).toThrow(/24 MP/);
  });
});

describe("shared pixel limit", () => {
  it("covers a 24 MP iPhone photo in either orientation and little more", () => {
    expect(() => assertRasterSize(5712, 4284)).not.toThrow();
    expect(() => assertRasterSize(4284, 5712)).not.toThrow();
    expect(() => assertRasterSize(5000, 4900)).not.toThrow();
    expect(() => assertRasterSize(5000, 4901)).toThrow(/too large/);
  });
});

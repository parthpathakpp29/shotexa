import { describe, expect, it } from "vitest";
import { compressLocalDocument } from "@/core/pdf/compress-document";
import { convertSizeEntry, formatSizeLimit, parseMaximumSize } from "@/core/size-limit";

describe("maximum-size entries", () => {
  it("treats only an empty entry as no limit", () => {
    expect(parseMaximumSize("", "KB")).toBeNull();
    expect(parseMaximumSize("   ", "MB")).toBeNull();
  });

  it.each(["0", "0.0", ".0", "0e5", "-0", "-5", "-0.0005"])("rejects %s as not greater than zero", (entry) => {
    for (const unit of ["KB", "MB"] as const) expect(() => parseMaximumSize(entry, unit)).toThrow(/greater than zero/);
  });

  it.each([["0.0005", "KB"], ["0.0000005", "MB"], ["5e-4", "KB"], ["0.0009999999999999999999999", "KB"], ["0.000000999999", "MB"]] as const)(
    "rejects the sub-byte limit %s %s", (entry, unit) => {
      expect(() => parseMaximumSize(entry, unit)).toThrow(/at least 1 byte/);
    });

  it("accepts exactly one byte in either unit", () => {
    expect(parseMaximumSize("0.001", "KB")).toBe(1);
    expect(parseMaximumSize("0.000001", "MB")).toBe(1);
    expect(parseMaximumSize("1e-3", "KB")).toBe(1);
  });

  it("converts fractional limits exactly and never rounds up", () => {
    expect(parseMaximumSize("0.5", "KB")).toBe(500);
    expect(parseMaximumSize(".5", "MB")).toBe(500_000);
    expect(parseMaximumSize("1.", "KB")).toBe(1000);
    expect(parseMaximumSize("1.005", "KB")).toBe(1005); // 1.005 * 1000 is 1004.9999999999999 in binary
    expect(parseMaximumSize("1.0019", "KB")).toBe(1001);
    expect(parseMaximumSize("20.4999999999999999999", "KB")).toBe(20_499);
    expect(parseMaximumSize("0020", "KB")).toBe(20_000);
    for (let bytes = 1; bytes < 5000; bytes += 7) {
      expect(parseMaximumSize(formatSizeLimit(bytes, "KB"), "KB")).toBe(bytes);
      expect(parseMaximumSize(formatSizeLimit(bytes, "MB"), "MB")).toBe(bytes);
    }
  });

  it.each(["abc", "1e", "1,5", "5 KB", "1.2.3", ".", "-", "0x10", "NaN", "Infinity", "-Infinity", "--5"])("rejects malformed entry %s", (entry) => {
    expect(() => parseMaximumSize(entry, "KB")).toThrow(/as a number/);
  });

  it.each(["1e999", "9007199254741", "99999999999999999999999"])("rejects the unrepresentable limit %s", (entry) => {
    expect(() => parseMaximumSize(entry, "KB")).toThrow(/too large/);
  });

  it("keeps the same limit across units and leaves invalid text as typed", () => {
    expect(convertSizeEntry("50", "KB", "MB")).toBe("0.05");
    expect(convertSizeEntry("0.05", "MB", "KB")).toBe("50");
    for (const entry of ["", "0.0005", "abc", "0"]) expect(convertSizeEntry(entry, "KB", "MB")).toBe(entry);
  });

  it("refuses a zero or fractional target in the PDF engine instead of ignoring it", async () => {
    const file = new File(["%PDF-1.7 synthetic"], "a.pdf");
    for (const target of [0, -1, 0.5, Number.NaN, Infinity]) {
      await expect(compressLocalDocument(file, { mode: "structure", quality: 0.8, target }, undefined, () => {})).rejects.toThrow(/at least 1 byte/);
    }
  });
});

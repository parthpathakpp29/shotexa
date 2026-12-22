import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkHeicDecoder } from "../../../../scripts/check-heic-decoder.mjs";

let root: string;
const put = (path: string, content: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};
const failures = () => checkHeicDecoder(root).failures.join("\n");

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "shotexa-heic-guard-"));
  put("package.json", JSON.stringify({ dependencies: { next: "16.4.6" } }));
  put("package-lock.json", JSON.stringify({ packages: { "": { dependencies: { next: "16.4.6" } }, "node_modules/next": { version: "16.4.6" } } }));
  put(".next/BUILD_ID", "synthetic");
  // Everything the legitimate native-decoder route emits.
  put(".next/server/app/heic-to-jpg.html", '<link rel="canonical" href="https://shotexa.com/heic-to-jpg"/><h1>HEIC to JPG Converter</h1>');
  put(".next/server/app/(utilities)/heic-to-jpg/page.js", 'e("heic-to-jpg");"This browser could not decode this HEIC file."');
  put(".next/static/chunks/native.js", 'if(/^(heic|heix)$/.test(k))new Blob([f],{type:"image/heic"});routes["/heic-to-jpg"]="HEIC Converter"');
  put("public/robots-note.txt", "/heic-to-jpg");
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("HEIC decoder release guard", () => {
  it("accepts the public route, its metadata and native decoding", () => {
    expect(checkHeicDecoder(root)).toEqual({ failures: [], scanned: 5 });
  });

  it.each(["heic-to", "heic2any", "libheif-js", "@su-engineering/heic"])("detects a restricted dependency on %s", (name) => {
    put("package.json", JSON.stringify({ dependencies: { [name]: "1.0.0" } }));
    expect(failures()).toContain(`Restricted decoder dependency ${name} in package.json`);
  });

  it("detects aliased and transitive decoder packages", () => {
    put("package.json", JSON.stringify({ dependencies: { photos: "npm:heic-to@1.6.6" } }));
    put("package-lock.json", JSON.stringify({ packages: { "": {}, "node_modules/photos": { name: "heic-to" }, "node_modules/a/node_modules/libheif-js": {} } }));
    expect(failures()).toContain("Restricted decoder dependency heic-to in package.json");
    expect(failures()).toContain("Restricted decoder package heic-to in package-lock.json");
    expect(failures()).toContain("Restricted decoder package libheif-js in package-lock.json");
  });

  it.each([
    ["libheif build", "/* libheif 1.23.6 */"], ["codec symbols", "libde265_init"], ["compiled shim", "isWasm2js:true"],
    ["package import", 'import("heic-to/csp")'], ["bundled path", "/node_modules/heic-to/dist/csp.js"], ["error text", "HEIF image not found"],
  ])("detects an emitted %s", (_label, content) => {
    put(".next/static/chunks/decoder.js", content);
    expect(failures()).toContain("in .next/static/chunks/decoder.js");
  });

  it.each(["public/vendor/libheif.wasm", "public/vendor/heic-to.js", "public/licenses/HEIC-NOTICES.txt"])("detects the restricted file %s", (path) => {
    put(path, "synthetic");
    expect(failures()).toContain(`Restricted decoder file ${path}`);
  });

  it("does not pass without a completed build", () => {
    rmSync(join(root, ".next"), { recursive: true });
    expect(failures()).toContain("Missing completed production BUILD_ID");
  });
});

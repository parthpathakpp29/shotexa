/**
 * Release guard: Shotexa converts HEIC with the browser's own decoder only. Bundled HEVC/HEIF decoders
 * stay out until their licensing is resolved (docs/v2.1/HEIC-LICENSE-RELEASE.md). The /heic-to-jpg route,
 * its metadata and src/core/conversion/native-heic.ts are legitimate, so every rule targets a decoder
 * package, file or compiled signature instead of the words "heic-to".
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Packages named by the distribution review as embedding, wrapping or falling back to a bundled decoder. */
export const RESTRICTED_PACKAGES = ["heic-to", "heic2any", "libheif-js", "@su-engineering/heic", "hevc.js", "heic-decode", "heic-convert"];
/** Exact decoder files recorded in the distribution review. */
const RESTRICTED_SHA256 = new Set([
  "d6ad000a632567ef3b8ff13063fdaa0d6b9fa3a51f49f2e91aa15c994965ade8",
  "f6657aa9470a6068e6e59713818c8bfe21882365fceac77c597f9b0bfed3e0c8",
]);
const SIGNATURES = [
  ["libheif", /libheif/i],
  ["libde265", /libde265/i],
  ["compiled decoder shim", /isWasm2js/],
  ["decoder error text", /HEIF image not found/],
  ["decoder notices", /HEIC-NOTICES/],
  // The package itself: heic-to, heic-to/csp or heic-to@1.6.6, but never the heic-to-jpg route slug.
  ["heic-to package", /node_modules[\\/]+heic-to[\\/]|["'`]heic-to(?:\/csp)?["'`]|heic-to@\d/],
  ["heic2any package", /heic2any/i],
];
const RESTRICTED_FILE = /^(?:libheif|libde265|heic2any|heic-to(?:-csp)?(?:\.min)?\.(?:c|m)?js|heic-notices|heic\.(?:js|mjs|wasm))/i;

const packageName = (path) => path.slice(path.lastIndexOf("node_modules/") + "node_modules/".length);

function* filesUnder(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* filesUnder(path);
    else if (entry.isFile()) yield path;
  }
}

export function checkHeicDecoder(root) {
  const failures = new Set();
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8"));
  const restricted = new Set(RESTRICTED_PACKAGES);
  const flagDependencies = (source, owner) => {
    for (const field of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
      for (const [name, range] of Object.entries(source[field] ?? {})) {
        const alias = /^npm:(@?[^@]+)/.exec(String(range))?.[1];
        if (restricted.has(name) || (alias && restricted.has(alias))) failures.add(`Restricted decoder dependency ${alias ?? name} in ${owner}`);
      }
    }
  };
  flagDependencies(manifest, "package.json");
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    if (path === "") flagDependencies(entry, "package-lock.json");
    else if (restricted.has(packageName(path)) || restricted.has(entry.name)) failures.add(`Restricted decoder package ${entry.name ?? packageName(path)} in package-lock.json`);
  }

  const build = join(root, ".next");
  if (!existsSync(join(build, "BUILD_ID"))) failures.add("Missing completed production BUILD_ID");
  const outputs = [join(build, "static"), join(build, "server"), join(root, "public")];
  for (const output of outputs) if (!existsSync(output)) failures.add(`Missing output directory: ${relative(root, output)}`);
  const buildFiles = existsSync(build) ? readdirSync(build, { withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(build, entry.name)) : [];

  let scanned = 0;
  for (const path of [...buildFiles, ...outputs.flatMap((output) => [...filesUnder(output)])]) {
    scanned++;
    const name = relative(root, path).replaceAll("\\", "/");
    if (RESTRICTED_FILE.test(basename(path))) failures.add(`Restricted decoder file ${name}`);
    const bytes = readFileSync(path);
    if (RESTRICTED_SHA256.has(createHash("sha256").update(bytes).digest("hex"))) failures.add(`Known decoder binary ${name}`);
    const text = bytes.toString("latin1");
    for (const [label, pattern] of SIGNATURES) if (pattern.test(text)) failures.add(`Decoder signature (${label}) in ${name}`);
  }
  return { failures: [...failures], scanned };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { failures, scanned } = checkHeicDecoder(process.cwd());
  if (failures.length) {
    console.error(`HEIC decoder check failed (${scanned} emitted/public files scanned):`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
  } else {
    console.log(`HEIC decoder check passed: no restricted decoder in dependencies or ${scanned} emitted/public files.`);
  }
}

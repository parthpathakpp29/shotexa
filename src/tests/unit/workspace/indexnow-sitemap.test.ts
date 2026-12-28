import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/indexnow/[key]/route";
import sitemap from "@/app/sitemap";
import { sitemapPaths } from "@/config/routes";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

const KEY = "synthetic-test-key";
const proof = (key: string, url = `https://shotexa.com/${KEY}.txt`, headers?: HeadersInit) => GET(new Request(url, { headers }), { params: Promise.resolve({ key }) });

describe("IndexNow ownership", () => {
  it("serves plain-text proof only for the right key on the production canonical host", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SHOTEXA_NOINDEX", "");
    vi.stubEnv("INDEXNOW_KEY", KEY);
    vi.stubEnv("VERCEL_DEPLOYMENT_ID", "dpl_synthetic");
    const response = await proof(KEY);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(response.headers.get("x-robots-tag")).toBe("noindex");
    expect(response.headers.get("x-shotexa-deployment")).toBe("dpl_synthetic");
    expect(await response.text()).toBe(KEY);
    expect(await (await proof(KEY, "http://127.0.0.1:3181/x", { host: "shotexa.com" })).text()).toBe(KEY);
    expect((await proof("a-guess")).status).toBe(404);
    expect((await proof(KEY, "https://www.shotexa.com/x")).status).toBe(404);
    expect((await proof(KEY, "https://shotexa-preview.vercel.app/x")).status).toBe(404);
    vi.stubEnv("VERCEL_ENV", "preview");
    expect((await proof(KEY)).status).toBe(404);
  });

  it("disables production proof with noindex or a missing or invalid key", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SHOTEXA_NOINDEX", "1");
    vi.stubEnv("INDEXNOW_KEY", KEY);
    expect((await proof(KEY)).status).toBe(404);
    vi.stubEnv("SHOTEXA_NOINDEX", "");
    vi.stubEnv("INDEXNOW_KEY", "invalid!");
    expect((await proof("invalid!")).status).toBe(404);
    vi.stubEnv("INDEXNOW_KEY", "");
    expect((await proof("")).status).toBe(404);
  });

  it("adds the key file address only when a valid key is configured", async () => {
    for (const [key, expected] of [[KEY, [{ source: `/${KEY}.txt`, destination: `/indexnow/${KEY}` }]], ["", []], ["bad/key*", []]] as const) {
      vi.resetModules();
      vi.stubEnv("INDEXNOW_KEY", key);
      const config = (await import("../../../../next.config")).default;
      expect(await config.rewrites!()).toEqual(expected);
    }
  });
});

it("dates the reviewed editorial changes and omits unverified dates", () => {
  const entries = sitemap();
  expect(entries.length).toBe(sitemapPaths().length);
  expect(entries.filter((entry) => entry.lastModified)).toHaveLength(39);
  expect(entries.find(entry => entry.url.endsWith("/heic-to-jpg"))?.lastModified).toBe("2026-12-24");
  for (const path of ["/tools", "/privacy"]) expect(entries.find(entry => entry.url.endsWith(path))?.lastModified).toBe("2026-12-28");
  for (const path of ["/about", "/image-resizer", "/compress-pdf", "/jpg-to-pdf", "/merge-pdf", "/qr-code-generator", "/qr-code-scanner"]) {
    expect(entries.find(entry => entry.url.endsWith(path))?.lastModified).toBe("2026-12-21");
  }
  for (const path of ["/design-studio", "/wedding-invitation-maker", "/mehndi-invitation-maker",
    "/sangeet-invitation-maker", "/cocktail-invitation-maker", "/reception-invitation-maker",
    "/engagement-invitation-maker", "/save-the-date-maker", "/wedding-itinerary-maker", "/wedding-welcome-poster-maker"]) {
    expect(entries.find(entry => entry.url.endsWith(path))?.lastModified).toBe("2026-12-19");
  }
  for (const path of ["/christmas-card-maker", "/new-year-card-maker"]) {
    expect(entries.find(entry => entry.url.endsWith(path))?.lastModified).toBe("2026-12-16");
  }
  expect(entries.find((entry) => entry.url.endsWith("/compress-screenshot"))?.lastModified).toBe("2026-12-11");
  expect(entries.find((entry) => entry.url.endsWith("/blur-screenshot"))?.lastModified).toBeUndefined();
});

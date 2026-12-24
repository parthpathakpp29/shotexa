import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/indexnow.txt/route";
import sitemap from "@/app/sitemap";
import { sitemapPaths } from "@/config/routes";

afterEach(() => vi.unstubAllEnvs());

describe("IndexNow ownership", () => {
  it("serves plain-text proof only on the production canonical host", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SHOTEXA_NOINDEX", "");
    vi.stubEnv("INDEXNOW_KEY", "synthetic-test-key");
    const proof = GET(new Request("https://shotexa.com/indexnow.txt"));
    expect(proof.status).toBe(200);
    expect(proof.headers.get("content-type")).toContain("text/plain");
    expect(proof.headers.get("x-robots-tag")).toBe("noindex");
    expect(await proof.text()).toBe("synthetic-test-key");
    const proxied = GET(new Request("http://127.0.0.1:3181/indexnow.txt", {
      headers: { host: "shotexa.com" },
    }));
    expect(await proxied.text()).toBe("synthetic-test-key");
    for (const url of ["https://www.shotexa.com/indexnow.txt", "https://shotexa.com/indexnow.txt?a=1",
      "https://shotexa-preview.vercel.app/indexnow.txt"]) {
      expect(GET(new Request(url)).status).toBe(404);
    }
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(GET(new Request("https://shotexa.com/indexnow.txt")).status).toBe(404);
  });

  it("disables production proof with noindex or invalid configuration", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("SHOTEXA_NOINDEX", "1");
    vi.stubEnv("INDEXNOW_KEY", "synthetic-test-key");
    const request = new Request("https://shotexa.com/indexnow.txt");
    expect(GET(request).status).toBe(404);
    vi.stubEnv("SHOTEXA_NOINDEX", "");
    vi.stubEnv("INDEXNOW_KEY", "invalid!");
    expect(GET(request).status).toBe(404);
  });
});

it("dates the reviewed editorial changes and omits unverified dates", () => {
  const entries = sitemap();
  expect(entries.length).toBe(sitemapPaths().length);
  expect(entries.filter((entry) => entry.lastModified)).toHaveLength(39);
  expect(entries.find(entry => entry.url.endsWith("/heic-to-jpg"))?.lastModified).toBe("2026-12-24");
  for (const path of ["/about", "/tools", "/privacy", "/image-resizer", "/compress-pdf", "/jpg-to-pdf", "/merge-pdf", "/qr-code-generator", "/qr-code-scanner"]) {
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

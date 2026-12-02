import { test as base, expect, type Request } from "@playwright/test";
import { writeFileSync } from "node:fs";
export * from "@playwright/test";

/** The public Preview review bootstrap is platform code; it carries no authored data. */
export function isPreviewReviewBootstrap(request: Request) {
  return !!process.env.SHOTEXA_PREVIEW_OIDC_TOKEN && request.url() === "https://vercel.live/_next-live/feedback/feedback.js" && request.method() === "GET" && request.postData() === null;
}

/** Short-lived project identity is attached only to the exact Preview origin. */
export const test = base.extend({
  context: async ({ context, baseURL }, runFixture, testInfo) => {
    const token = process.env.SHOTEXA_PREVIEW_OIDC_TOKEN;
    const platform: { url: string; method: string; bodyBytes: number; hasPreviewIdentity: boolean }[] = [];
    context.on("request", request => {
      if (isPreviewReviewBootstrap(request)) platform.push({ url: request.url(), method: request.method(), bodyBytes: request.postDataBuffer()?.length ?? 0, hasPreviewIdentity: !!request.headers()["x-vercel-trusted-oidc-idp-token"] });
    });
    if (token && baseURL) {
      const origin = new URL(baseURL).origin;
    if (!/^https:\/\/shotexa-[a-z0-9-]+-parthpathakpp1s-projects\.vercel\.app$/.test(origin)) throw new Error("Exact Shotexa Preview origin required for test identity");
      await context.addInitScript(() => sessionStorage.setItem("vercel-live-feedback-optout", "1"));
      await context.route(`${origin}/**`, async route => {
        // Fetch without following redirects, so an auth header cannot reach another host.
        try {
          const response = await route.fetch({
            headers: { ...route.request().headers(), "x-vercel-trusted-oidc-idp-token": token },
            maxRedirects: 0,
            maxRetries: ["GET", "HEAD"].includes(route.request().method()) ? 2 : 0,
          });
          try { await route.fulfill({ response }); }
          finally { await response.dispose(); }
        } catch (error) {
          throw new Error((error instanceof Error ? error.message : "Preview request failed").replaceAll(token, "[REDACTED]"));
        }
      });
    }
    try { await runFixture(context); }
    finally {
      await context.unrouteAll({ behavior: "ignoreErrors" });
      for (const asset of platform) { expect(asset.bodyBytes).toBe(0); expect(asset.hasPreviewIdentity).toBe(false); }
      writeFileSync(testInfo.outputPath("platform-network.json"), JSON.stringify(platform, null, 2));
    }
  },
  request: async ({ request, baseURL }, runFixture) => {
    const token = process.env.SHOTEXA_PREVIEW_OIDC_TOKEN;
    if (!token || !baseURL) { await runFixture(request); return; }
    const origin = new URL(baseURL).origin;
    if (!/^https:\/\/shotexa-[a-z0-9-]+-parthpathakpp1s-projects\.vercel\.app$/.test(origin)) throw new Error("Exact Shotexa Preview origin required for test identity");
    const authenticated = new Proxy(request, {
      get(target, property) {
        const value = Reflect.get(target, property);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          if (["get", "head", "fetch", "post", "put", "patch", "delete"].includes(String(property)) && typeof args[0] === "string" && new URL(args[0], origin).origin === origin) {
            const options = (args[1] ?? {}) as { headers?: Record<string, string>; maxRedirects?: number; maxRetries?: number; method?: string };
            args[1] = { ...options, headers: { ...options.headers, "x-vercel-trusted-oidc-idp-token": token }, maxRedirects: 0, maxRetries: (["get", "head"].includes(String(property)) || property === "fetch" && ["GET", "HEAD"].includes((options.method ?? "GET").toUpperCase())) ? 2 : 0 };
          }
          const result = Reflect.apply(value, target, args);
          if (result instanceof Promise) return result.catch((error: unknown) => { throw new Error((error instanceof Error ? error.message : "Preview request failed").replaceAll(token, "[REDACTED]")); });
          return result;
        };
      },
    });
    await runFixture(authenticated);
  },
});

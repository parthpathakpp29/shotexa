import { test as base } from "@playwright/test";
export * from "@playwright/test";

/** Short-lived project identity is attached only to the exact Preview origin. */
export const test = base.extend({
  context: async ({ context, baseURL }, runFixture) => {
    const token = process.env.SHOTEXA_PREVIEW_OIDC_TOKEN;
    if (token && baseURL) {
      const origin = new URL(baseURL).origin;
      await context.route(`${origin}/**`, async route => {
        // Fetch without following redirects, so an auth header cannot reach another host.
        const response = await route.fetch({
          headers: { ...route.request().headers(), "x-vercel-trusted-oidc-idp-token": token },
          maxRedirects: 0,
        });
        try { await route.fulfill({ response }); }
        finally { await response.dispose(); }
      });
    }
    await runFixture(context);
  },
  request: async ({ request, baseURL }, runFixture) => {
    const token = process.env.SHOTEXA_PREVIEW_OIDC_TOKEN;
    if (!token || !baseURL) { await runFixture(request); return; }
    const origin = new URL(baseURL).origin;
    const authenticated = new Proxy(request, {
      get(target, property) {
        const value = Reflect.get(target, property);
        if (typeof value !== "function") return value;
        return (...args: unknown[]) => {
          if (["get", "head", "fetch", "post", "put", "patch", "delete"].includes(String(property)) && typeof args[0] === "string" && new URL(args[0], origin).origin === origin) {
            const options = (args[1] ?? {}) as { headers?: Record<string, string>; maxRedirects?: number };
            args[1] = { ...options, headers: { ...options.headers, "x-vercel-trusted-oidc-idp-token": token }, maxRedirects: 0 };
          }
          return Reflect.apply(value, target, args);
        };
      },
    });
    await runFixture(authenticated);
  },
});

/**
 * Site-wide configuration. Production is the only indexable environment: Vercel preview
 * deployments (VERCEL_ENV=preview) and development are always noindex (architecture §50).
 */
export const SOCIAL_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: "Shotexa screenshot, image, PDF and QR tools" };
const publicSupportEmail = process.env.NEXT_PUBLIC_SHOTEXA_SUPPORT_EMAIL?.trim();
export const SUPPORT_EMAIL = publicSupportEmail && /^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(publicSupportEmail) ? publicSupportEmail : undefined;

export const SITE = {
  name: "Shotexa",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://shotexa.com").replace(/\/$/, ""),
  tagline: "Everything you need for screenshots — private, fast, and in your browser.",
  description:
    "Stitch screenshots, resize images, create and compress PDFs, and work with QR codes directly in your browser. Files stay on your device.",
  trustLine: "Processed locally · Files stay on your device",
} as const;

/** Indexable only on the production deployment. */
export function isIndexable(env: Record<string, string | undefined> = process.env): boolean {
  if (env.SHOTEXA_NOINDEX === "1") return false;
  if (env.VERCEL_ENV) return env.VERCEL_ENV === "production";
  return env.NODE_ENV === "production";
}

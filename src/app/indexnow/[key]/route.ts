import { isIndexable } from "@/config/site";

/**
 * Proof of ownership for IndexNow, reached as /<key>.txt through the rewrite in next.config.ts.
 * The protocol asks owners to keep the key and its address between them and the search engines, so
 * nothing here confirms or reveals it: without the right key every request is a plain 404.
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  const key = process.env.INDEXNOW_KEY ?? "";
  if (process.env.VERCEL_ENV !== "production" || !isIndexable() || host !== "shotexa.com" ||
      !/^[a-zA-Z0-9-]{8,128}$/.test(key) || (await params).key !== key) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(key, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
      // Lets the release workflow confirm which release is live without a Vercel access token.
      "X-Shotexa-Deployment": process.env.VERCEL_DEPLOYMENT_ID ?? "",
    },
  });
}

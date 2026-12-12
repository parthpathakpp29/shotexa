import { isIndexable } from "@/config/site";

export function GET(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const key = process.env.INDEXNOW_KEY ?? "";
  if (process.env.VERCEL_ENV !== "production" || !isIndexable() ||
      host !== "shotexa.com" || url.search || !/^[a-zA-Z0-9-]{8,128}$/.test(key)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return new Response(key, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

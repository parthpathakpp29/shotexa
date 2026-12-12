import type { MetadataRoute } from "next";
import { sitemapPaths } from "@/config/routes";
import { SITEMAP_LASTMOD } from "@/config/sitemap-lastmod";
import { SITE } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths().map((path) => ({
    url: `${SITE.url}${path === "/" ? "" : path}`,
    ...(SITEMAP_LASTMOD[path] && { lastModified: SITEMAP_LASTMOD[path] }),
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.8,
  }));
}

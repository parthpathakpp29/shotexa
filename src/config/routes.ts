/**
 * Route metadata helpers: canonical URLs, indexability and the sitemap list.
 * One genuinely different intent = one indexable page (architecture §10). Unfinished tool
 * routes exist for workspace continuity but stay noindex and out of the sitemap.
 */
import type { Metadata } from "next";
import { isIndexable, SITE, SOCIAL_IMAGE } from "./site";
import { WEDDING_PAGES } from "./wedding";
import { STUDIO_PAGES } from "./design-studio";
import { FORMAT_CONVERSION_LIST } from "./format-conversions";
import { TOOL_LIST, TOOLS, toolByRoute, type ToolId } from "./tools";

export interface StaticRoute {
  path: `/${string}`;
  title: string;
  description: string;
  indexable: boolean;
}

export const STATIC_ROUTES: StaticRoute[] = [
  ...WEDDING_PAGES.map(page => ({ path: page.path, title: page.title, description: page.description, indexable: true })),
  ...STUDIO_PAGES.map(page => ({ path: page.path, title: page.title, description: page.description, indexable: true })),
  { path: "/", title: "Shotexa – Free Private Screenshot Tools Online", description: "Stitch screenshots, hide sensitive information, extract text and create PDFs directly in your browser. Files stay on your device.", indexable: true },
  { path: "/tools", title: "All Screenshot Tools | Shotexa", description: "Every Shotexa screenshot tool — stitch, redact, extract text, PDF and more, all processed locally in your browser.", indexable: true },
  { path: "/workflows", title: "Screenshot Workflows & Recipes | Shotexa", description: "Connect Shotexa tools into local screenshot workflows for safe sharing, product assets, bug reports, documentation and web-ready exports.", indexable: true },
  { path: "/privacy", title: "How Shotexa Keeps Screenshots Local | Shotexa", description: "Learn how Shotexa processes screenshots in your browser, keeps files in the current workspace and clears them when the tab closes or reloads.", indexable: true },
  { path: "/alternatives", title: "Shotexa Alternatives & Comparisons | Shotexa", description: "Compare Shotexa with screenshot, image conversion and PDF tools to find the right workflow, with clear strengths and limitations for each.", indexable: true },
  { path: "/alternatives/xnapper", title: "Xnapper Alternative for Windows & Web | Shotexa", description: "Compare Xnapper’s native Mac capture with Shotexa’s browser tools for existing screenshots, including frames, backgrounds, local redaction and stitching.", indexable: true },
  { path: "/alternatives/cleanshot-x", title: "CleanShot X Alternative for Windows & Cross-Platform | Shotexa", description: "Compare CleanShot X’s Mac capture workflow with Shotexa’s browser tools for stitching, decorating and manually reviewing redactions on existing screenshots.", indexable: true },
  { path: "/alternatives/snagit", title: "Free Snagit Alternative Online | Shotexa", description: "Compare Snagit’s capture workflow with Shotexa’s browser tools for existing screenshots. Extract editable text, review redactions and stitch overlapping images.", indexable: true },
  { path: "/alternatives/pika", title: "Free Pika.style Alternative for Screenshot Mockups | Shotexa", description: "Compare Pika.style and Shotexa for screenshot mockups. See how frames, background colors, export sizes and browser-local editing fit your workflow.", indexable: true },
  { path: "/alternatives/shots-so", title: "Free Shots.so Alternative for Screenshot Editing | Shotexa", description: "Compare Shots.so and Shotexa for product mockups and UI work. See when to use visual diff, backgrounds or device frames on screenshots you already have.", indexable: true },
  { path: "/alternatives/freeconvert", title: "FreeConvert Alternative for Local Image Conversion | Shotexa", description: "Compare Shotexa's browser-local image and PDF-page tools with FreeConvert's broad cloud converter. See format coverage, privacy differences and limitations.", indexable: true },
  { path: "/alternatives/convertio", title: "Convertio Alternative for Screenshot Conversion | Shotexa", description: "Compare local PNG, JPG and WebP workflows in Shotexa with Convertio's wider cloud format catalog, batch options and published retention policy.", indexable: true },
  { path: "/alternatives/ilovepdf", title: "iLovePDF Alternative for PDF Page Images | Shotexa", description: "Compare Shotexa's local PDF-to-PNG/JPG page rendering with iLovePDF's broader PDF editing and embedded-image extraction tools.", indexable: true },
  ...FORMAT_CONVERSION_LIST.map((conversion) => ({ path: `/${conversion.id}` as const, title: conversion.title, description: conversion.description, indexable: true })),
];

/** Paths that belong in sitemap.xml: indexable static pages + live tools only. */
export function sitemapPaths(): string[] {
  return [...STATIC_ROUTES.filter((r) => r.indexable).map((r) => r.path), ...TOOL_LIST.filter((t) => t.status === "live").map((t) => t.route)];
}

const robotsFor = (indexable: boolean): Metadata["robots"] => (indexable && isIndexable() ? { index: true, follow: true } : { index: false, follow: true });

function socialMetadata(path: string, title: string, description: string): Metadata {
  const wedding = WEDDING_PAGES.find((page) => page.path === path);
  const studio = STUDIO_PAGES.find(page => page.path === path);
  const image = wedding
    ? { ...SOCIAL_IMAGE, url: "/wedding/social" + wedding.path + ".jpg", alt: wedding.socialAlt, type: "image/jpeg" }
    : studio
      ? { ...SOCIAL_IMAGE, url: "/design-studio/social" + studio.path + ".jpg", alt: studio.socialAlt, type: "image/jpeg" }
      : SOCIAL_IMAGE;
  return {
    openGraph: { type: "website", siteName: SITE.name, locale: "en_US", title, description, url: path, images: [image] },
    ...((wedding || studio) && { twitter: { card: "summary_large_image", title, description, images: [image] } }),
  };
}

export function staticMetadata(path: StaticRoute["path"]): Metadata {
  const r = STATIC_ROUTES.find((x) => x.path === path)!;
  return {
    title: r.title,
    description: r.description,
    alternates: { canonical: path },
    ...socialMetadata(path, r.title, r.description),
    robots: robotsFor(r.indexable),
  };
}

export function toolMetadata(id: ToolId): Metadata {
  const t = TOOLS[id];
  return {
    title: t.seo.title,
    description: t.seo.description,
    alternates: { canonical: t.route },
    ...socialMetadata(t.route, t.seo.title, t.seo.description),
    robots: robotsFor(t.status === "live"),
  };
}

/** Input capture is intentional only on the homepage and tool routes, never information pages. */
export function acceptsScreenshotInput(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return path === "/" || path === "/workflows" || FORMAT_CONVERSION_LIST.some((conversion) => `/${conversion.id}` === path && conversion.engine === "raster") || !!toolByRoute(path);
}

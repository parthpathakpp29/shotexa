/**
 * Tool registry — one entry per genuinely different workflow (architecture §10–12).
 * Drives navigation, tool tabs, "Continue with…", metadata, canonical URLs and the sitemap.
 *
 * status:
 *  - "live"    production tool, indexable, in the sitemap
 *  - "preview" route + workspace shell exist (files carry over) but the tool is not finished:
 *              noindex, not in the sitemap, honest "coming next" state
 */
import { UTILITY_TOOLS, type UtilityId } from "./utility-tools";

export type ToolId = UtilityId | "stitch" | "combine" | "safe-share" | "blur" | "extract-text" | "structured-data" | "pdf" | "searchable-pdf" | "editor" | "annotate" | "split" | "compress" | "convert" | "beautify" | "compare" | "metadata" | "remove-background" | "batch" | "pdf-to-jpg" | "svg-to-png";

export type ToolStatus = "live" | "preview";
export type ToolIcon = "stitch" | "combine" | "shield" | "blur" | "text" | "pdf" | "crop" | "pen" | "scissors" | "compress" | "convert" | "sparkles" | "compare" | "eraser" | "batch" | "qr";

/** Grouping used by every discovery surface (tools page, header menu, footer). */
export type ToolCategory = "create" | "protect" | "documents" | "edit" | "utilities";

export interface ToolConfig {
  id: ToolId;
  /** Short name used in tabs and actions. */
  name: string;
  route: `/${string}`;
  status: ToolStatus;
  icon: ToolIcon;
  category: ToolCategory;
  /** One sentence: what the tool does. */
  summary: string;
  /** Minimum screenshots needed. */
  minFiles: 1 | 2;
  /** File inputs and jobs are scoped to the individual tool route. */
  standalone?: boolean;
  seo: { title: string; h1: string; description: string };
  /**
   * Tools offered after this one succeeds. Only live tools belong here: an unfinished
   * route must never be presented as a normal next action (see `continuationsFor`).
   */
  continueWith: ToolId[];
}

export const TOOLS: Record<ToolId, ToolConfig> = {
  ...UTILITY_TOOLS,
  "pdf-to-jpg": {
    id: "pdf-to-jpg", name: "PDF to JPG", route: "/pdf-to-jpg", status: "live", category: "documents", icon: "pdf", minFiles: 1,
    summary: "Turn selected PDF pages into clear JPG or PNG images.",
    seo: { title: "PDF to JPG Converter – Select Pages & Resolution | Shotexa", h1: "Convert PDF Pages to JPG", description: "Preview PDF pages, choose pages and resolution, then export JPG or PNG images locally in your browser. Download one page or a ZIP of many." },
    continueWith: ["editor", "beautify", "compress", "metadata"],
  },
  "svg-to-png": {
    id: "svg-to-png", name: "SVG to PNG", route: "/svg-to-png", status: "live", category: "edit", icon: "convert", minFiles: 1,
    summary: "Rasterize safe SVG artwork to sharp PNG or JPG images.",
    seo: { title: "SVG to PNG Converter – Resize & Export Privately | Shotexa", h1: "Convert SVG to Transparent PNG", description: "Turn passive SVG artwork into transparent PNG or background-filled JPG images. Choose dimensions and convert locally, without uploading the artwork." },
    continueWith: ["editor", "beautify", "compress", "metadata"],
  },
  stitch: {
    id: "stitch",
    name: "Smart Stitch",
    route: "/stitch-screenshots",
    status: "live",
    category: "create",
    icon: "stitch",
    summary: "Join overlapping screenshots into one long image automatically.",
    minFiles: 2,
    seo: {
      title: "Stitch Overlapping Screenshots Online | Shotexa",
      h1: "Smart Screenshot Stitcher",
      description: "Join overlapping scrolling screenshots into one long image with Smart Stitch. Review the detected seam, adjust it by hand and export in your browser.",
    },
    continueWith: ["safe-share", "annotate", "beautify", "compare", "pdf", "split", "editor", "extract-text", "combine", "compress"],
  },
  combine: {
    id: "combine",
    name: "Combine",
    route: "/combine-screenshots",
    status: "live",
    category: "create",
    icon: "combine",
    summary: "Place screenshots side by side or in a stack.",
    minFiles: 2,
    seo: { title: "Combine Screenshots Side by Side or in a Grid | Shotexa", h1: "Combine Screenshots Into One Image", description: "Arrange screenshots side by side, stack them vertically or build a grid. Set spacing, alignment and background, then export one image in your browser." },
    continueWith: ["safe-share", "annotate", "beautify", "editor", "pdf", "extract-text", "split", "compress", "metadata"],
  },
  beautify: {
    id: "beautify",
    name: "Beautifier",
    route: "/screenshot-beautifier",
    status: "live",
    category: "create",
    icon: "sparkles",
    summary: "Create mockups, optional watermarks, saved brand kits and multi-image screenshot packs.",
    minFiles: 1,
    seo: {
      title: "Screenshot Beautifier with Backgrounds & Frames | Shotexa",
      h1: "Beautify Screenshots With Templates and Backgrounds",
      description: "Style screenshots with frames, templates and backgrounds. Match colors to your screenshot, add an optional watermark or export a branded ZIP pack.",
    },
    continueWith: ["editor", "annotate", "safe-share", "compare", "compress", "pdf", "combine"],
  },
  compare: {
    id: "compare",
    name: "Compare",
    route: "/compare-screenshots",
    status: "live",
    category: "create",
    icon: "compare",
    summary: "Measure what changed between two screenshots.",
    minFiles: 2,
    seo: {
      title: "Compare Two Screenshots with a Visual Diff | Shotexa",
      h1: "Compare Two Screenshots Online",
      description: "Compare two screenshots with a before-and-after slider, overlay or pixel diff. Align images, ignore changing regions and export a report in your browser.",
    },
    continueWith: ["editor", "annotate", "beautify", "safe-share", "compress", "pdf"],
  },
  "safe-share": {
    id: "safe-share",
    name: "Safe Share",
    route: "/redact-screenshot",
    status: "live",
    category: "protect",
    icon: "shield",
    summary: "Find likely sensitive text, faces and readable plate text locally, then review and redact before sharing.",
    minFiles: 1,
    seo: {
      title: "Redact Screenshots, Faces & Personal Information | Shotexa",
      h1: "Smart Privacy Guard for Screenshot Redaction",
      description: "Hide personal information in images with local text and face suggestions, manual plate redaction, flattened exports and metadata removal. Free, private, no account.",
    },
    continueWith: ["extract-text", "pdf", "annotate", "beautify", "editor", "combine", "compress", "metadata", "batch"],
  },
  blur: {
    id: "blur",
    name: "Blur",
    route: "/blur-screenshot",
    status: "live",
    category: "protect",
    icon: "blur",
    summary: "Blur or pixelate parts of a screenshot.",
    minFiles: 1,
    seo: { title: "Blur Screenshot Online – Free & Private | Shotexa", h1: "Blur a Screenshot Online", description: "Blur or pixelate parts of a screenshot privately in your browser." },
    continueWith: ["extract-text", "pdf", "annotate", "beautify", "editor", "combine", "compress"],
  },
  "extract-text": {
    id: "extract-text",
    name: "Extract Text",
    route: "/screenshot-to-text",
    status: "live",
    category: "documents",
    icon: "text",
    summary: "Copy the text in a screenshot.",
    minFiles: 1,
    seo: { title: "Screenshot to Text – Free Private OCR | Shotexa", h1: "Convert Screenshot to Text", description: "Extract editable text from screenshots with on-device OCR." },
    continueWith: ["structured-data", "searchable-pdf", "pdf", "safe-share"],
  },
  "structured-data": {
    id: "structured-data",
    name: "Screenshot to Data",
    route: "/screenshot-to-data",
    status: "live",
    category: "documents",
    icon: "text",
    summary: "Extract editable tables and structured data from screenshots.",
    minFiles: 1,
    seo: {
      title: "Screenshot to Data – Extract Tables, CSV, XLSX & JSON | Shotexa",
      h1: "Extract Tables and Data From Screenshots",
      description: "Reconstruct editable tables, key/value fields, code and documents from screenshots, then export CSV, XLSX, JSON or Markdown — locally in your browser.",
    },
    continueWith: ["extract-text", "safe-share", "pdf", "annotate", "beautify"],
  },
  pdf: {
    id: "pdf",
    name: "PDF",
    route: "/screenshot-to-pdf",
    status: "live",
    category: "documents",
    icon: "pdf",
    summary: "Turn screenshots into a PDF with smart page breaks.",
    minFiles: 1,
    seo: { title: "Screenshot to PDF – Free & Private Converter | Shotexa", h1: "Convert Screenshots to PDF", description: "Convert screenshots into a PDF with smart page breaks, locally in your browser." },
    continueWith: ["searchable-pdf", "extract-text", "safe-share"],
  },
  "searchable-pdf": {
    id: "searchable-pdf",
    name: "Searchable PDF",
    route: "/screenshot-to-searchable-pdf",
    status: "live",
    category: "documents",
    icon: "pdf",
    summary: "Keep the screenshot look and add a searchable OCR text layer.",
    minFiles: 1,
    seo: {
      title: "Screenshot to Searchable PDF – OCR PDF Converter | Shotexa",
      h1: "Convert Screenshots to Searchable PDF",
      description: "Turn screenshots into searchable PDFs with local OCR and smart page breaks in your browser.",
    },
    continueWith: ["safe-share", "pdf", "extract-text"],
  },
  editor: {
    id: "editor",
    // Not "Edit": it sits in the Edit category, and "Edit / Edit" reads as a mistake.
    name: "Editor",
    route: "/screenshot-editor",
    status: "live",
    category: "edit",
    icon: "crop",
    summary: "Crop, resize, rotate and flip a screenshot.",
    minFiles: 1,
    seo: {
      title: "Screenshot Editor Online – Crop, Resize & Rotate | Shotexa",
      h1: "Edit a Screenshot Online",
      description: "Crop, resize, rotate and flip screenshots at full resolution — privately in your browser. Your original is never changed.",
    },
    continueWith: ["annotate", "beautify", "compare", "safe-share", "extract-text", "pdf", "combine", "split", "compress", "convert"],
  },
  annotate: {
    id: "annotate",
    name: "Annotate",
    route: "/annotate-screenshot",
    status: "live",
    category: "edit",
    icon: "pen",
    summary: "Add arrows, boxes, highlights, text and numbered steps.",
    minFiles: 1,
    seo: {
      title: "Annotate Screenshot Online – Add Arrows, Text & Highlights | Shotexa",
      h1: "Annotate a Screenshot Online",
      description: "Add arrows, boxes, highlights, text, freehand notes and numbered steps to screenshots at full resolution — privately in your browser. Your original is never changed.",
    },
    continueWith: ["safe-share", "beautify", "compare", "pdf", "combine", "extract-text", "editor", "split", "compress", "convert"],
  },
  split: {
    id: "split",
    name: "Split",
    route: "/split-long-screenshot",
    status: "live",
    category: "edit",
    icon: "scissors",
    summary: "Cut a long screenshot into several images.",
    minFiles: 1,
    seo: {
      title: "Split a Long Screenshot into Multiple Images | Shotexa",
      h1: "Split a Long Screenshot Into Multiple Images",
      description: "Split a long screenshot into equal parts, fixed-height sections or at custom cut lines. Download full-resolution PNG, JPEG or WebP pieces.",
    },
    continueWith: ["combine", "annotate", "beautify", "editor", "safe-share", "extract-text", "pdf", "compress", "convert"],
  },
  compress: {
    id: "compress",
    name: "Compress",
    route: "/compress-screenshot",
    status: "live",
    category: "edit",
    icon: "compress",
    summary: "Make a screenshot file smaller.",
    minFiles: 1,
    seo: {
      title: "Compress Screenshots Without Resizing | Shotexa",
      h1: "Compress a Screenshot Online",
      description: "Reduce screenshot file size without changing pixel dimensions. Set JPEG or WebP quality, try a target size and check the measured file size before saving.",
    },
    continueWith: ["editor", "annotate", "beautify", "safe-share", "extract-text", "pdf", "combine"],
  },
  convert: {
    id: "convert",
    name: "Convert",
    route: "/convert-screenshot",
    status: "live",
    category: "edit",
    icon: "convert",
    summary: "Change a screenshot to PNG, JPEG or WebP.",
    minFiles: 1,
    seo: {
      title: "Convert Screenshot – PNG, JPEG & WebP | Shotexa",
      h1: "Convert a Screenshot to PNG, JPEG or WebP",
      description: "Convert screenshots between PNG, JPEG and WebP at the same size, with a background of your choice for transparent images — privately in your browser.",
    },
    continueWith: ["editor", "annotate", "beautify", "safe-share", "extract-text", "pdf", "combine"],
  },
  metadata: {
    id: "metadata",
    name: "Privacy Clean",
    route: "/remove-image-metadata",
    status: "live",
    category: "protect",
    icon: "eraser",
    summary: "Remove GPS, EXIF and other private metadata.",
    minFiles: 1,
    seo: { title: "Remove Image Metadata – Free EXIF & GPS Remover | Shotexa", h1: "Remove Metadata From Images", description: "Remove GPS, EXIF and other privacy-sensitive metadata locally in your browser." },
    continueWith: ["safe-share", "extract-text", "pdf"],
  },
  "remove-background": {
    id: "remove-background",
    name: "Remove Background",
    route: "/remove-background",
    status: "live",
    category: "edit",
    icon: "eraser",
    summary: "Isolate a subject, refine its mask and replace or preserve transparency.",
    minFiles: 1,
    seo: {
      title: "Remove Background from Image Online — Private Browser Tool | Shotexa",
      h1: "Remove an Image Background Locally",
      description: "Remove image backgrounds in your browser, refine the mask, export a transparent PNG or WebP, and replace the background without uploading your image.",
    },
    continueWith: ["beautify", "batch", "editor", "annotate", "compress", "convert"],
  },
  batch: {
    id: "batch",
    name: "Batch",
    route: "/batch-screenshots",
    status: "live",
    category: "edit",
    icon: "batch",
    summary: "Compress, convert, resize, privacy-clean or remove backgrounds from several images.",
    minFiles: 2,
    seo: {
      title: "Batch Process Screenshots Online – Compress, Convert & Resize | Shotexa",
      h1: "Batch Process Screenshots Online",
      description: "Process screenshots sequentially, including local background removal, and download the results together as a ZIP — privately in your browser.",
    },
    continueWith: ["beautify", "editor", "safe-share", "extract-text", "pdf"],
  },
};

export const TOOL_LIST: ToolConfig[] = Object.values(TOOLS);

export const toolById = (id: ToolId): ToolConfig => TOOLS[id];
export const toolByRoute = (route: string): ToolConfig | undefined => TOOL_LIST.find((t) => t.route === route);

export const isLive = (id: ToolId): boolean => TOOLS[id].status === "live";
/** Every finished tool, in registry order. */
export const LIVE_TOOLS: ToolId[] = TOOL_LIST.filter((t) => t.status === "live").map((t) => t.id);
/** Routes that exist but are not finished; shown only under an explicit "Coming soon". */
export const UPCOMING_TOOLS: ToolId[] = TOOL_LIST.filter((t) => t.status !== "live").map((t) => t.id);

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  create: "Create",
  protect: "Protect",
  documents: "Text & documents",
  edit: "Images and editing",
  utilities: "QR utilities",
};

export interface ToolGroup {
  id: ToolCategory;
  label: string;
  tools: ToolId[];
}

/**
 * Live tools grouped for navigation. One ordered source for the tools page, the header
 * menu and the footer, so a new tool appears everywhere by changing only the registry.
 */
export const TOOL_GROUPS: ToolGroup[] = (["create", "protect", "documents", "edit", "utilities"] as ToolCategory[])
  .map((id) => ({ id, label: CATEGORY_LABELS[id], tools: LIVE_TOOLS.filter((t) => TOOLS[t].category === id) }))
  .filter((group) => group.tools.length > 0);

/**
 * Next actions after a tool succeeds. Unfinished routes are filtered out here rather than
 * in each component, so no surface can offer a "Coming soon" tool as a working action.
 */
export function continuationsFor(id: ToolId): ToolId[] {
  return TOOLS[id].continueWith.filter(isLive);
}

export interface SuggestionContext {
  /** Original screenshots currently in the workspace. */
  originals: number;
  /** Tool that produced the selected file, when it is a Shotexa result. */
  producedBy?: ToolId;
  /** The selected image already has an OCR result in this session. */
  hasOcr?: boolean;
}

/**
 * Deterministic "what next" for the connected workspace — a small ordered rule list, not a
 * ranking engine. First matching rule wins; every result is a live tool.
 */
export function suggestedNext(ctx: SuggestionContext): ToolId[] {
  if (ctx.hasOcr) return ["searchable-pdf", "pdf", "safe-share"];
  // A privacy result is already redacted and metadata-cleaned: offer what to do with it.
  if (ctx.producedBy && (["safe-share", "blur", "metadata"] as ToolId[]).includes(ctx.producedBy)) {
    return ["extract-text", "pdf", "combine"];
  }
  if (ctx.producedBy) return continuationsFor(ctx.producedBy).slice(0, 3);
  if (ctx.originals >= 2) return ["stitch", "combine", "safe-share"];
  return ["safe-share", "extract-text", "pdf"];
}

/** Tool tabs above the workspace preview; multi-image tools only appear when they apply. */
export function suggestedTools(fileCount: number): ToolId[] {
  const single: ToolId[] = ["editor", "annotate", "remove-background", "safe-share", "blur", "extract-text", "structured-data", "pdf", "metadata"];
  return fileCount >= 2 ? ["stitch", "combine", "batch", ...single] : single;
}

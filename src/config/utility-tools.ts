import type { ToolConfig } from "./tools";

export type UtilityId = "image-resizer" | "compress-pdf" | "jpg-to-pdf" | "merge-pdf" | "qr-code-generator" | "qr-code-scanner" | "heic-to-jpg";

export const UTILITY_TOOLS: Record<UtilityId, ToolConfig> = {
  "image-resizer": {
    id: "image-resizer", name: "Image Resizer", route: "/image-resizer", status: "live", category: "edit", icon: "crop", minFiles: 1, standalone: true,
    summary: "Resize photos and signatures to specific dimensions and file sizes.",
    seo: { h1: "Image Resizer", title: "Image Resizer by Pixels, Percentage or KB | Shotexa", description: "Resize photos and signatures with pixel, percentage and print dimensions. Set a file-size range, verify actual bytes and download JPG, PNG or WebP locally." },
    continueWith: ["jpg-to-pdf", "remove-background", "metadata"],
  },
  "compress-pdf": {
    id: "compress-pdf", name: "Compress PDF", route: "/compress-pdf", status: "live", category: "documents", icon: "compress", minFiles: 1, standalone: true,
    summary: "Optimize PDFs locally and check them against a file-size limit.",
    seo: { h1: "Compress PDF", title: "Compress PDF Locally and Check a KB Limit | Shotexa", description: "Reduce PDF size in your browser. Compare actual bytes, choose structure optimization or JPEG recompression, and process several documents without uploads." },
    continueWith: ["merge-pdf", "jpg-to-pdf", "pdf-to-jpg"],
  },
  "jpg-to-pdf": {
    id: "jpg-to-pdf", name: "JPG to PDF", route: "/jpg-to-pdf", status: "live", category: "documents", icon: "pdf", minFiles: 1, standalone: true,
    summary: "Arrange photos and scans into one PDF with custom page layouts.",
    seo: { h1: "JPG to PDF", title: "JPG to PDF Converter for Photos and Scans | Shotexa", description: "Arrange JPG, PNG and WebP images into a PDF with page previews, rotation, margins and paper sizes. Create and download the PDF on your device." },
    continueWith: ["compress-pdf", "merge-pdf", "pdf", "image-resizer"],
  },
  "merge-pdf": {
    id: "merge-pdf", name: "Merge PDF", route: "/merge-pdf", status: "live", category: "documents", icon: "combine", minFiles: 2, standalone: true,
    summary: "Preview, reorder and combine individual pages from PDFs.",
    seo: { h1: "Merge PDF", title: "Merge PDF Files and Reorder Pages Locally | Shotexa", description: "Combine PDFs in your browser. Preview individual pages, remove extras and arrange the final order before downloading or compressing the merged file." },
    continueWith: ["compress-pdf", "jpg-to-pdf", "pdf-to-jpg"],
  },
  "qr-code-generator": {
    id: "qr-code-generator", name: "QR Code Generator", route: "/qr-code-generator", status: "live", category: "utilities", icon: "qr", minFiles: 1, standalone: true,
    summary: "Create scan-checked static codes and printable sheets.",
    seo: { h1: "QR Code Generator", title: "Free QR Code Generator with Logo and SVG | Shotexa", description: "Create static QR codes for websites, Wi-Fi, contacts and more. Customize the design, check readability and export PNG, SVG or printable PDF." },
    continueWith: ["qr-code-scanner"],
  },
  "qr-code-scanner": {
    id: "qr-code-scanner", name: "QR Code Scanner", route: "/qr-code-scanner", status: "live", category: "utilities", icon: "qr", minFiles: 1, standalone: true,
    summary: "Read a QR code from an image or your camera and inspect the content.",
    seo: { h1: "QR Code Scanner", title: "QR Code Scanner for Images and Camera | Shotexa", description: "Read QR codes from screenshots, photos or a permitted camera. Inspect and copy the decoded text locally before choosing whether to use it." },
    continueWith: ["qr-code-generator"],
  },
  "heic-to-jpg": {
    id: "heic-to-jpg", name: "HEIC Converter", route: "/heic-to-jpg", status: "live", category: "edit", icon: "convert", minFiles: 1, standalone: true,
    summary: "Convert supported HEIC photos with your browser’s native decoder.",
    seo: { h1: "HEIC to JPG Converter", title: "HEIC to JPG, PNG or WebP in Supported Safari | Shotexa", description: "Convert supported HEIC still photos to JPG, PNG or WebP with native browser decoding. Check file sizes, preview results and download a batch as a ZIP." },
    continueWith: ["image-resizer", "jpg-to-pdf"],
  },
};


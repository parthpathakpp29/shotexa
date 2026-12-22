import { openPdf, renderPdfPage, type LocalPdf } from "@/core/conversion/pdf-images";
import type { CompressedDocument, CompressionOptions } from "./compress-document";

export async function compressPdf(file: File, options: CompressionOptions, signal: AbortSignal, progress: (fraction: number) => void) {
  signal.throwIfAborted();
  let result: CompressedDocument;
  if (typeof Worker === "function" && typeof OffscreenCanvas === "function") {
    const worker = new Worker(new URL("../../workers/compress-pdf.worker.ts", import.meta.url), { type: "module" });
    let cancel: () => void = () => {};
    try {
      result = await new Promise<CompressedDocument>((resolve, reject) => {
        cancel = () => reject(new DOMException("Processing cancelled.", "AbortError"));
        signal.addEventListener("abort", cancel, { once: true });
        worker.onerror = () => reject(new Error("Could not start the local PDF worker."));
        worker.onmessage = (event: MessageEvent<{ result?: CompressedDocument; error?: string; progress?: number }>) => {
          const data = event.data;
          if (data.result) resolve(data.result);
          else if (data.error) reject(new Error(data.error));
          else if (data.progress !== undefined) progress(data.progress * 0.8);
        };
        worker.postMessage({ file, options });
      });
    } finally {
      signal.removeEventListener("abort", cancel);
      worker.terminate();
    }
  } else {
    const { compressLocalDocument } = await import("./compress-document");
    result = await compressLocalDocument(file, options, signal, fraction => progress(fraction * 0.8));
  }
  await validatePdf(result.blob, result.pages, signal);
  progress(1);
  return result;
}

export async function validatePdf(blob: Blob, expectedPages: number, signal: AbortSignal) {
  const doc = await openPdf(new File([blob], "output.pdf", { type: "application/pdf" }), { signal, strict: true });
  const destroy = () => { void doc.destroy().catch(() => undefined); };
  signal.addEventListener("abort", destroy, { once: true });
  try {
    if (doc.numPages !== expectedPages) throw new Error("The PDF page count changed during export.");
    for (let n = 1; n <= doc.numPages; n++) {
      signal.throwIfAborted();
      const page = await doc.getPage(n);
      try {
        const { width, height } = page.getViewport({ scale: 1 });
        if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("The exported PDF contains invalid page dimensions.");
        await page.getOperatorList();
      } finally { page.cleanup(); }
    }
  } finally {
    signal.removeEventListener("abort", destroy);
    await doc.destroy().catch(() => undefined);
  }
  signal.throwIfAborted();
}

export async function documentThumbnail(doc: LocalPdf, pageNumber: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const page = await doc.getPage(pageNumber);
  let scale: number;
  try {
    const size = page.getViewport({ scale: 1 });
    scale = Math.min(1, 440 / Math.max(size.width, size.height));
  } finally { page.cleanup(); }
  return (await renderPdfPage(doc, pageNumber, scale, "png", 0.9, signal)).blob;
}

let transferred: { file: File; expires: number } | undefined;
let expiration: ReturnType<typeof setTimeout> | undefined;

export function transferToCompressor(blob: Blob, name: string) {
  clearTimeout(expiration);
  transferred = { file: new File([blob], name, { type: "application/pdf" }), expires: Date.now() + 15_000 };
  expiration = setTimeout(() => { transferred = undefined; }, 15_000);
}

export function takeTransfer() {
  clearTimeout(expiration);
  const value = transferred;
  transferred = undefined;
  return value && value.expires > Date.now() ? value.file : undefined;
}

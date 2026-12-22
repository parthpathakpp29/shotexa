import type { PDFDocument } from "pdf-lib";

export const PDF_ACCEPT = ".pdf,application/pdf";
export const MAX_DOCUMENT_BYTES = 40_000_000;
export const MAX_DOCUMENT_PAGES = 80;

export async function loadLocalDocument(file: Blob, signal?: AbortSignal, mode: "compress" | "merge" = "compress") {
  signal?.throwIfAborted();
  if (file.size < 12 || file.size > MAX_DOCUMENT_BYTES) throw new Error("Choose a PDF under 40 MB.");
  const header = await file.slice(0, 8).text();
  if (!/^%PDF-\d\.\d/.test(header)) throw new Error("This file does not have a valid PDF header.");
  const bytes = await file.arrayBuffer();
  const { PDFDocument, PDFDict, PDFName } = await import("pdf-lib");
  signal?.throwIfAborted();
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true, parseSpeed: 250 });
  } catch (error) {
    if (error instanceof Error && /encrypt/i.test(error.message)) throw new Error("This PDF is encrypted. Choose an unprotected copy.");
    throw new Error("This PDF could not be read. Export a fresh copy and retry.");
  }
  signal?.throwIfAborted();
  const pages = doc.getPageCount();
  if (pages <= 0 || pages > MAX_DOCUMENT_PAGES) throw new Error("Choose a PDF with 1–80 pages.");
  const name = PDFName.of;
  if (doc.catalog.has(name("Perms")) || doc.context.enumerateIndirectObjects().some(([, entry]) => {
    if (!(entry instanceof PDFDict)) return false;
    return entry.has(name("ByteRange")) || entry.get(name("FT")) === name("Sig") || entry.get(name("Type")) === name("Sig");
  })) throw new Error("This PDF has a signature or certification. Rewriting it would invalidate that signature.");
  if (mode === "merge" && doc.catalog.has(name("AcroForm"))) throw new Error("This PDF includes interactive forms. Export a flattened copy before merging.");
  return { doc, pages };
}

export async function saveLocalPdf(doc: PDFDocument, signal?: AbortSignal) {
  signal?.throwIfAborted();
  const bytes = await doc.save({ useObjectStreams: true, updateFieldAppearances: false, objectsPerTick: 40 });
  signal?.throwIfAborted();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export interface MergePage { file: File; page: number }

export async function mergeLocalDocuments(pages: MergePage[], signal: AbortSignal, progress: (fraction: number) => void) {
  if (!pages.length || pages.length > MAX_DOCUMENT_PAGES) throw new Error("Keep 1–80 pages for the merged PDF.");
  const { PDFDocument, PDFName, PDFArray, PDFDict, PDFString, PDFHexString } = await import("pdf-lib");
  const out = await PDFDocument.create();
  const files = new Map<File, { outputIndex: number; page: number }[]>();
  pages.forEach(({ file, page }, outputIndex) => {
    const selection = files.get(file) ?? [];
    selection.push({ outputIndex, page });
    files.set(file, selection);
  });
  const copied = new Map<number, Awaited<ReturnType<PDFDocument["copyPages"]>>[number]>();
  let done = 0;
  for (const [file, selections] of files) {
    signal.throwIfAborted();
    const { doc, pages: count } = await loadLocalDocument(file, signal, "merge");
    if (selections.some(entry => !Number.isInteger(entry.page) || entry.page < 1 || entry.page > count)) throw new Error("A selected page no longer exists.");
    // Copy all selections from a file together to retain one copy of shared fonts and images.
    for (const [index, page] of (await out.copyPages(doc, selections.map(item => item.page - 1))).entries()) {
      signal.throwIfAborted();
      const keys = PDFName.of;
      const annotations = page.node.lookupMaybe(keys("Annots"), PDFArray);
      if (annotations) {
        // Retain visible annotations and simple web links. Named destinations and active
        // actions depend on the old document catalog and are omitted.
        for (let i = annotations.size() - 1; i >= 0; i--) {
          const annotation = annotations.lookupMaybe(i, PDFDict);
          if (!annotation) { annotations.remove(i); continue; }
          annotation.delete(keys("AA"));
          annotation.delete(keys("Dest"));
          const action = annotation.lookupMaybe(keys("A"), PDFDict);
          if (!action) continue;
          const uri = action.get(keys("URI"));
          const url = uri instanceof PDFString || uri instanceof PDFHexString ? uri.decodeText() : "";
          let http = false;
          try { const parsed = new URL(url); http = ["https:", "http:"].includes(parsed.protocol); } catch {}
          if (action.get(keys("S")) !== keys("URI") || !http) annotation.delete(keys("A"));
          else action.delete(keys("Next"));
        }
      }
      copied.set(selections[index].outputIndex, page);
      progress(++done / pages.length * 0.85);
    }
  }
  for (let index = 0; index < pages.length; index++) out.addPage(copied.get(index)!);
  return saveLocalPdf(out, signal);
}

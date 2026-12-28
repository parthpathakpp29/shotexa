"use client";

import { ArrowRight, RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PHOTO_ACCEPT } from "@/core/image-encode/photo-input";
import { PDF_ACCEPT, MAX_DOCUMENT_PAGES } from "@/core/pdf/local-documents";
import type { CompressedDocument, CompressionOptions } from "@/core/pdf/compress-document";
import type { PhotoPage, PhotoPdfOptions } from "@/core/pdf/image-document";
import type { MergePage } from "@/core/pdf/local-documents";
import { BatchError, prepareBatch } from "@/core/pdf/batch-intake";
import { convertSizeEntry, formatSizeLimit, parseMaximumSize, type SizeUnit } from "@/core/size-limit";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { addLocalFiles, bytesLabel, control, DownloadButton, Field, FileDrop, FileList, JobStatus, muted, PageOrder, PageThumbnail, panel, ResultCue, useLocalJob, ZipDownload } from "./local-workspace";

const pageCount = (count: number) => `${count} ${count === 1 ? "page" : "pages"}`;
type PdfResult = { blob: Blob; name: string; pages: number; note?: string };

function PdfPreview({ file, label }: { file?: Blob; label: string }) {
  const [state, setState] = useState<{ file: Blob; preview?: Blob; error?: boolean }>();
  useEffect(() => {
    if (!file) return;
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      const [{ openPdf }, { documentThumbnail }] = await Promise.all([import("@/core/conversion/pdf-images"), import("@/core/pdf/document-client")]);
      const doc = await openPdf(new File([file], "preview.pdf", { type: "application/pdf" }), { signal });
      try {
        const preview = await documentThumbnail(doc, 1, signal);
        if (!signal.aborted) setState({ file, preview });
      } finally { await doc.destroy(); }
    })().catch(() => { if (!signal.aborted) setState({ file, error: true }); });
    return () => controller.abort();
  }, [file]);
  if (!file) return null;
  return <figure className="min-w-0">
    <PageThumbnail preview={state?.file === file ? state.preview : undefined} />
    <figcaption className={muted}>{label} · {state?.file === file ? state.error ? "Preview unavailable" : "First page" : "Loading preview…"}</figcaption>
  </figure>;
}

function PdfOutput({ result }: { result?: PdfResult }) {
  const router = useRouter();
  const job = useLocalJob();
  if (!result) return null;
  return <section id="pdf-output" aria-label="PDF output" className={panel + " grid scroll-mt-20 gap-3"}>
    <div className="grid gap-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <PdfPreview file={result.blob} label="Result" />
      <div className="min-w-0">
        <h2 className="t-h3">PDF ready</h2>
        <p className={muted}>{pageCount(result.pages)} · {bytesLabel(result.blob.size)} · {result.blob.size.toLocaleString("en-US")} bytes</p>
        {result.note && <p className={muted}>{result.note}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <DownloadButton blob={result.blob} name={result.name}>Download PDF</DownloadButton>
          <Button variant="dark" disabled={job.busy} onClick={async () => {
            const sent = await job.run(async () => {
              const { transferToCompressor } = await import("@/core/pdf/document-client");
              transferToCompressor(result.blob, result.name);
              return true;
            }, { track: false });
            if (sent) {
              router.push("/compress-pdf");
            }
          }}>Open in Compress PDF <ArrowRight className="size-4" aria-hidden /></Button>
        </div>
      </div>
    </div>
    <JobStatus job={job} />
  </section>;
}

type CompressionRow = { file: File; name: string; result?: CompressedDocument; error?: string };
const targetChoices = [100_000, 200_000, 500_000, 1_000_000, 2_000_000];

export function PdfCompressor() {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<CompressionRow[]>([]);
  const [selection, setSelection] = useState(0);
  const [mode, setMode] = useState<CompressionOptions["mode"]>("structure");
  const [quality, setQuality] = useState(0.8);
  const [targetEntry, setTargetEntry] = useState("");
  const [targetError, setTargetError] = useState("");
  const [appliedTarget, setAppliedTarget] = useState<number | null>(null);
  const [unit, setUnit] = useState<SizeUnit>("KB");
  const targetInput = useRef<HTMLInputElement>(null);
  const job = useLocalJob();
  function clearResults() { setRows([]); job.reset(); }
  function changeTarget(entry: string) { setTargetEntry(entry); setTargetError(""); clearResults(); }
  useEffect(() => {
    let active = true;
    void import("@/core/pdf/document-client").then(({ takeTransfer }) => {
      if (!active) return;
      const file = takeTransfer();
      if (file) setFiles(prior => prior.length ? prior : [file]);
    });
    return () => { active = false; };
  }, []);
  async function run() {
    clearResults();
    setSelection(0);
    let target: number | null;
    try {
      target = parseMaximumSize(targetEntry, unit);
    } catch (cause) {
      setTargetError((cause as Error).message);
      requestAnimationFrame(() => targetInput.current?.focus());
      return;
    }
    setAppliedTarget(target);
    const results = await job.run(async (signal, progress) => {
      if (quality < 0.5 || quality > 1) throw new Error("Choose a quality between 50 and 100.");
      const { compressPdf } = await import("@/core/pdf/document-client");
      const output: CompressionRow[] = [];
      let retained = 0;
      for (const [index, file] of files.entries()) {
        signal.throwIfAborted();
        const name = file.name.replace(/\.pdf$/i, "") + "-optimized.pdf";
        try {
          const result = await compressPdf(file, { mode, quality, target }, signal, fraction => progress((index + fraction) / files.length, `Checking document ${index + 1} of ${files.length}`));
          retained += result.blob.size;
          if (retained > 120_000_000) throw new Error("The completed PDFs exceed the output memory budget. Try fewer files.");
          output.push({ file, name, result });
        } catch (error) {
          signal.throwIfAborted();
          output.push({ file, name, error: error instanceof Error ? error.message : "Could not compress this file." });
        }
      }
      if (output.every(row => row.error)) job.setError("No document could be optimized. Check the messages for each file.");
      return output;
    }, { batch: files.length > 1, completed: values => values.some(row => row.result), ready: values => {
      const finished = values.flatMap(row => row.result ?? []);
      const missed = target === null ? 0 : finished.filter(result => result.blob.size > target).length;
      if (!finished.length) return "";
      return `${finished.length} of ${values.length} ${values.length === 1 ? "PDF" : "PDFs"} ready to download.${missed ? ` ${missed} above the target size.` : ""}`;
    } });
    if (results) setRows(results);
  }
  const selected = rows[selection];
  return <div className="grid items-start gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
    <div className={panel + " grid content-start gap-4"}>
      <FileDrop multiple label="Choose PDF files" hint="Unsigned, unencrypted PDFs · up to 8" accept={PDF_ACCEPT} disabled={job.busy} onFiles={incoming => {
        try { setFiles(addLocalFiles(files, incoming, 8)); if (incoming.length) trackAnalyticsEvent("tool_file_added"); clearResults(); setSelection(0); }
        catch (error) { job.setError((error as Error).message); }
      }} />
      <fieldset disabled={job.busy} className="grid min-w-0 gap-4">
        <Field label="Compression mode" hint={mode === "structure" ? "Rewrite PDF objects while retaining page content and image quality." : "Re-encode compatible JPEG images. Fine image detail may change."}>
          <select className={control} value={mode} onChange={event => { setMode(event.target.value as CompressionOptions["mode"]); clearResults(); }}>
            <option value="structure">Optimize structure</option><option value="images">Recompress embedded JPEGs</option>
          </select>
        </Field>
        {mode === "images" && <Field label="JPEG quality ceiling (%)" hint="If needed for a target, the compressor can try 50% quality.">
          <input type="number" className={control} min={50} max={100} value={Math.round(quality * 100) || ""} onChange={event => { setQuality(Number(event.target.value) / 100); clearResults(); }} />
        </Field>}
        <div className="flex flex-wrap gap-1.5" aria-label="PDF target presets">
          {targetChoices.map(bytes => <Button key={bytes} variant="secondary" aria-pressed={formatSizeLimit(bytes, unit) === targetEntry} onClick={() => {
            const next = bytes >= 1_000_000 ? "MB" : "KB";
            setUnit(next);
            changeTarget(formatSizeLimit(bytes, next));
          }}>{bytes >= 1_000_000 ? `${bytes / 1_000_000} MB` : `${bytes / 1000} KB`}</Button>)}
        </div>
        <div className="grid grid-cols-2 items-start gap-3">
          <Field label="Maximum size" error={targetError}><input ref={targetInput} className={control} type="text" inputMode="decimal" autoComplete="off" value={targetEntry} placeholder="Optional" onChange={event => changeTarget(event.target.value)} /></Field>
          <Field label="Size unit"><select className={control} value={unit} onChange={event => {
            const next = event.target.value as SizeUnit;
            const entry = convertSizeEntry(targetEntry, unit, next);
            setUnit(next);
            // An unchanged entry now means a different limit, so results for the old one no longer apply.
            if (entry === targetEntry && entry.trim()) changeTarget(entry);
            else setTargetEntry(entry);
          }}><option value="KB">KB</option><option value="MB">MB</option></select></Field>
        </div>
      </fieldset>
      <Button variant="dark" disabled={job.busy || !files.length} onClick={() => void run()}>Compress PDFs</Button>
      <ResultCue job={job} target="compression-results" />
    </div>
    <section id="compression-results" aria-label="Compression results" className={panel + " grid scroll-mt-20 content-start gap-4"}>
      <h2 className="t-h3">Documents and results</h2>
      <fieldset disabled={job.busy} className="min-w-0"><FileList files={files} onRemove={index => { setFiles(files.filter((_, i) => i !== index)); clearResults(); setSelection(0); }} /></fieldset>
      <JobStatus job={job} />
      {rows.length > 0 && <ul className="grid gap-2">
        {rows.map(({ file, name, result, error }, index) => <li key={index} className="flex flex-wrap items-center gap-2 rounded-md border border-line p-2">
          <div className="min-w-0 flex-1">
            <button type="button" className="min-h-9 max-w-full break-all text-left text-sm font-semibold text-accent-ink underline underline-offset-4" aria-pressed={selection === index} onClick={() => setSelection(index)}>{file.name}</button>
            {result && <>
              <p className={muted}>{bytesLabel(file.size)} → {bytesLabel(result.blob.size)} · {(100 * (1 - result.blob.size / file.size)).toFixed(1)}% reduction</p>
              <p className={muted}>{result.blob.size.toLocaleString("en-US")} bytes · {pageCount(result.pages)} · {result.reusedOriginal ? "Original is smallest" : result.recompressed ? `${result.recompressed} JPEG ${result.recompressed === 1 ? "stream" : "streams"} recompressed` : "Structure optimized"}</p>
              {appliedTarget !== null && <p className={result.blob.size <= appliedTarget ? muted : "text-sm leading-relaxed text-error"}>{result.blob.size <= appliedTarget ? "Within target size" : "Above target. Try JPEG recompression, fewer pages or a lower-resolution source scan."}</p>}
            </>}
            {error && <p className="text-sm text-error">{error}</p>}
          </div>
          {result && <DownloadButton blob={result.blob} name={result.reusedOriginal ? file.name : name} />}
        </li>)}
      </ul>}
      {!job.busy && (selected?.file || files[0]) && <div className="grid grid-cols-2 gap-3">
        <PdfPreview file={selected?.file ?? files[0]} label="Original" />
        {selected?.result && <PdfPreview file={selected.result.blob} label="Optimized" />}
      </div>}
      {rows.length > 0 && <ZipDownload entries={rows.flatMap(row => row.result ? [{ name: row.result.reusedOriginal ? row.file.name : row.name, input: row.result.blob }] : [])} name="optimized-pdfs.zip" />}
      {!files.length && !job.busy && <p className={muted}>Choose a document to preview its first page.</p>}
    </section>
  </div>;
}

type PageItem = { id: string; label: string; preview?: Blob };
type MergeItem = MergePage & PageItem;

export function PdfMerge() {
  const [pages, setPages] = useState<MergeItem[]>([]);
  const [result, setResult] = useState<PdfResult>();
  const job = useLocalJob();
  function change(value: MergeItem[]) { setPages(value); setResult(undefined); job.reset(); }
  async function add(files: File[]) {
    if (!files.length) return;
    const loaded = await job.run(async (signal, progress) => {
      const [{ openPdf }, { documentThumbnail }, { loadLocalDocument }] = await Promise.all([
        import("@/core/conversion/pdf-images"), import("@/core/pdf/document-client"), import("@/core/pdf/local-documents"),
      ]);
      let total = pages.length;
      const batch = await prepareBatch(files, pages.length, signal, async (file, i) => {
        const next: MergeItem[] = [];
        const { pages: count } = await loadLocalDocument(file, signal, "merge");
        total += count;
        if (total > MAX_DOCUMENT_PAGES) throw new BatchError("The workspace can hold up to 80 pages. Remove some pages first.");
        const source = await openPdf(file, { signal, strict: true });
        try {
          for (let page = 1; page <= source.numPages; page++) {
            signal.throwIfAborted();
            const preview = await documentThumbnail(source, page, signal).catch(() => undefined);
            next.push({ id: crypto.randomUUID(), file, page, preview, label: `${file.name} · page ${page}` });
            progress((i + page / source.numPages) / files.length, `Loading PDF ${i + 1} of ${files.length}`);
          }
        } finally { await source.destroy(); }
        return next;
      }, () => { addLocalFiles([...new Set(pages.map(page => page.file))], files, 12); });
      return batch.flat();
    }, { track: false });
    if (!loaded) return;
    trackAnalyticsEvent("tool_file_added");
    change([...pages, ...loaded]);
  }
  return <div className="grid gap-4">
    <div className={panel + " grid gap-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FileDrop multiple label="Add PDFs" hint="Add at least two documents · 80 pages total" accept={PDF_ACCEPT} disabled={job.busy} onFiles={files => void add(files)} />
        <Button variant="dark" disabled={job.busy || new Set(pages.map(page => page.file)).size < 2} onClick={async () => {
          setResult(undefined);
          const count = pages.length;
          const blob = await job.run(async (signal, progress) => {
            const [{ mergeLocalDocuments }, { validatePdf }] = await Promise.all([import("@/core/pdf/local-documents"), import("@/core/pdf/document-client")]);
            const output = await mergeLocalDocuments(pages, signal, progress);
            await validatePdf(output, pages.length, signal);
            return output;
          }, { batch: true, ready: () => `PDF ready to download · ${pageCount(count)}.` });
          if (blob) setResult({ blob, name: "merged.pdf", pages: count });
        }}>Merge PDFs</Button>
      </div>
      <JobStatus job={job} />
      <ResultCue job={job} target="pdf-output" />
      <p className={muted}>Page text stays searchable. Document bookmarks and internal destinations may be lost. Signed files and interactive forms are unsupported.</p>
      {pages.length > 0 && <fieldset disabled={job.busy} className={job.busy ? "pointer-events-none min-w-0" : "min-w-0"}>
        <legend className="mb-2 text-sm font-semibold">{pages.length} selected pages</legend>
        <PageOrder pages={pages} onChange={change} />
      </fieldset>}
    </div>
    <PdfOutput result={result} />
  </div>;
}

type PhotoItem = PageItem & PhotoPage;
const basePhotoOptions: PhotoPdfOptions = { paper: "a4", orientation: "auto", margin: 10, fit: "fit", width: 210, height: 297, quality: 0.9, grayscale: false, searchable: false };

export function ImageToPdf() {
  const [pages, setPages] = useState<PhotoItem[]>([]);
  const [settings, setSettings] = useState(basePhotoOptions);
  const [result, setResult] = useState<PdfResult>();
  const job = useLocalJob();
  // Adding files reports next to the picker. Page previews and exports report beside the pages.
  const intake = useLocalJob();
  const busy = job.busy || intake.busy;

  function clearResult() { setResult(undefined); job.reset(); }
  function change(options: Partial<PhotoPdfOptions>) {
    setSettings(old => ({ ...old, ...options }));
    setPages(old => old.map(page => ({ ...page, preview: undefined })));
    clearResult();
    intake.reset();
  }
  async function add(files: File[]) {
    if (!files.length || busy) return;
    const next = await intake.run(async (signal, progress) => {
      const { photoPageLayout, previewPhotoPage } = await import("@/core/pdf/image-document");
      const total = files.length + pages.length;
      const added = await prepareBatch(files, pages.length, signal, async (file, index): Promise<PhotoItem> => {
        const item = { id: crypto.randomUUID(), file, rotation: 0, label: file.name };
        const preview = await previewPhotoPage(item, settings, signal);
        progress((index + 1) / total, `Preparing preview ${index + 1} of ${files.length}`);
        return { ...item, preview };
      }, () => {
        addLocalFiles(pages.map(page => page.file), files, 24);
        photoPageLayout(1000, 1000, settings);
      });
      const kept: PhotoItem[] = [];
      for (const [index, page] of pages.entries()) {
        signal.throwIfAborted();
        kept.push({ ...page, preview: page.preview ?? await previewPhotoPage(page, settings, signal) });
        progress((files.length + index + 1) / total, "Refreshing page previews");
      }
      return [...kept, ...added];
    }, { track: false });
    if (!next) return;
    trackAnalyticsEvent("tool_file_added");
    setPages(next);
    clearResult();
  }
  async function previews(items: PhotoItem[]) {
    const next = await job.run(async (signal, progress) => {
      const { previewPhotoPage } = await import("@/core/pdf/image-document");
      const result: PhotoItem[] = [];
      for (const [index, item] of items.entries()) {
        signal.throwIfAborted();
        const preview = item.preview ?? await previewPhotoPage(item, settings, signal);
        result.push({ ...item, preview });
        progress((index + 1) / items.length, `Preparing preview ${index + 1} of ${items.length}`);
      }
      return result;
    }, { track: false });
    if (next) setPages(next);
  }
  async function build() {
    setResult(undefined);
    intake.reset();
    const output = await job.run(async (signal, progress) => {
      const { createPhotoDocument } = await import("@/core/pdf/image-document");
      return createPhotoDocument(pages, settings, signal, progress);
    }, { batch: pages.length > 1, ready: () => `PDF ready to download · ${pageCount(pages.length)}.` });
    if (output) setResult({ blob: output.blob, name: "images.pdf", pages: pages.length, note: settings.searchable ? output.textFound ? "English OCR text layer included. Review recognized text in a PDF reader." : "OCR did not find readable text." : undefined });
  }
  const booleanOption = (key: "grayscale" | "searchable", label: ReactNode) =>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={settings[key]} onChange={event => change({ [key]: event.target.checked })} />{label}</label>;
  return <div className="grid gap-4">
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
      <div className={panel + " grid content-start gap-4"}>
        <FileDrop multiple label="Add images" hint="JPEG, PNG, WebP · up to 24" accept={PHOTO_ACCEPT} disabled={busy} onFiles={incoming => void add(incoming)} />
        <JobStatus job={intake} />
        <fieldset disabled={busy} className="grid min-w-0 gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Paper"><select value={settings.paper} className={control} onChange={event => change({ paper: event.target.value as PhotoPdfOptions["paper"] })}>
              <option value="a4">A4</option><option value="a3">A3</option><option value="letter">Letter</option><option value="original">Original</option><option value="custom">Custom</option>
            </select></Field>
            {settings.paper !== "original" && <Field label="Orientation"><select value={settings.orientation} className={control} onChange={event => change({ orientation: event.target.value as PhotoPdfOptions["orientation"] })}>
              <option value="auto">Auto</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option>
            </select></Field>}
            {settings.paper === "custom" && <>
              <Field label="Width (mm)"><input className={control} type="number" min={10} value={settings.width || ""} onChange={event => change({ width: Number(event.target.value) })} /></Field>
              <Field label="Height (mm)"><input className={control} type="number" min={10} value={settings.height || ""} onChange={event => change({ height: Number(event.target.value) })} /></Field>
            </>}
            <Field label="Margin (mm)"><input className={control} type="number" min={0} value={settings.margin} onChange={event => change({ margin: Number(event.target.value) })} /></Field>
            <Field label="Image quality (%)"><input className={control} type="number" min={50} max={100} value={Math.round(settings.quality * 100) || ""} onChange={event => change({ quality: Number(event.target.value) / 100 })} /></Field>
          </div>
          <Field label="Image fitting"><select value={settings.fit} className={control} onChange={event => change({ fit: event.target.value as PhotoPdfOptions["fit"] })}>
            <option value="fit">Fit whole image</option><option value="fill">Fill and crop</option><option value="stretch">Stretch to fit</option>
          </select></Field>
          <div>{booleanOption("grayscale", "Grayscale document enhancement")}{booleanOption("searchable", "Searchable text (English OCR)")}</div>
        </fieldset>
        <Button variant="dark" disabled={busy || !pages.length} onClick={() => void build()}>Create PDF</Button>
        <ResultCue job={job} target="pdf-output" />
      </div>
      <section aria-label="Document pages" className={panel + " grid content-start gap-3"}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="t-h3">Pages</h2>
          {pages.some(page => !page.preview) && <Button variant="secondary" disabled={busy} onClick={() => void previews(pages)}>Refresh previews</Button>}
        </div>
        <JobStatus job={job} />
        {!pages.length && <p className={muted}>Add images to review your page order and layout.</p>}
        <fieldset disabled={busy} className={busy ? "pointer-events-none min-w-0" : "min-w-0"}>
          <PageOrder pages={pages} onChange={items => { setPages(items); clearResult(); }} actions={page =>
            <Button variant="ghost" aria-label={`Rotate ${page.label}`} className="min-h-11 min-w-11 p-0" onClick={() => {
              clearResult();
              void previews(pages.map(item => item.id === page.id ? { ...item, rotation: (item.rotation + 90) % 360, preview: undefined } : item));
            }}><RotateCw aria-hidden className="size-4" /></Button>} />
        </fieldset>
      </section>
    </div>
    <PdfOutput result={result} />
  </div>;
}

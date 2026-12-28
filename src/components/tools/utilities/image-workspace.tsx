"use client";
/* eslint-disable @next/next/no-img-element -- The source and result are private Blob URLs. */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PHOTO_ACCEPT } from "@/core/image-encode/photo-input";
import { FORMAT_EXT, formatOfMime, type OutputFormat } from "@/core/image-encode/formats";
import { sniffImageType } from "@/core/image/validate";
import type { ResizedImage, ResizeOptions, Size } from "@/core/image-encode/advanced-resize";
import { convertSizeEntry, formatSizeLimit, parseMaximumSize, type SizeUnit } from "@/core/size-limit";
import { addLocalFiles, bytesLabel, control, DownloadButton, Field, FileDrop, FileList, JobStatus, muted, panel, rasterStage, ResultCue, useBlobUrl, useLocalJob, ZipDownload } from "./local-workspace";
import { trackAnalyticsEvent } from "@/lib/analytics";

/** Half size: a resize that visibly does something, in the source's own format, whatever the image. */
const defaults: ResizeOptions = {
  width: 50, height: 50, unit: "%", dpi: 300, ratio: null, mode: "fit", format: "jpeg", quality: 0.9,
  minimum: 0, maximum: null, reduceDimensions: false, background: "#ffffff",
};
const presets: Record<string, Partial<ResizeOptions>> = {
  "Application photo · 600 × 600": { width: 600, height: 600, unit: "px", ratio: null, mode: "crop", format: "jpeg", maximum: 50_000 },
  "Signature · 600 × 200": { width: 600, height: 200, unit: "px", ratio: null, mode: "fill", format: "png" },
  "Document · 1,600 px wide": { width: 1600, unit: "px", ratio: "source", mode: "fit", format: "jpeg" },
  "Social square · 1,080 × 1,080": { width: 1080, height: 1080, unit: "px", ratio: null, mode: "crop", format: "jpeg" },
  "Social portrait · 1,080 × 1,350": { width: 1080, height: 1350, unit: "px", ratio: null, mode: "crop", format: "jpeg" },
};
const modes = {
  fit: "Keep the whole image inside the bounds. The final dimensions can be smaller.",
  fill: "Keep the whole image and pad to the exact box, using transparency for PNG and WebP.",
  crop: "Fill the exact box, trimming the edges around the centre.",
  stretch: "Fill the exact box by scaling each axis independently.",
};
/** Safari answers a WebP request with a PNG. */
const canCreateWebp = () => new Promise<boolean>(resolve => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  canvas.toBlob(blob => resolve(blob?.type === "image/webp"), "image/webp");
});
/** Each file keeps its own format. A browser that can't write WebP gets PNG, which keeps transparency. */
async function sourceFormat(file: File, webp: boolean): Promise<OutputFormat> {
  const mime = sniffImageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  const format = mime ? formatOfMime(mime) : null;
  return format === "webp" && !webp ? "png" : format ?? "jpeg";
}

/** Displayed dimensions, with any embedded rotation applied, without decoding in our own code. */
function displayedSize(file: File, signal: AbortSignal): Promise<Size | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    const finish = (size: Size | null) => { URL.revokeObjectURL(url); resolve(signal.aborted ? null : size); };
    image.onload = () => finish({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => finish(null);
    image.src = url;
  });
}
type Result = { source: File; name: string; format?: OutputFormat; kept?: boolean; originalPreview?: Blob; value?: ResizedImage; limited?: boolean; error?: string };

const grew = (row: Result) => !!row.value && row.value.blob.size > row.source.size;
function sizeChange(before: number, after: number) {
  const percent = Math.round(Math.abs(after - before) / before * 100);
  return after === before ? "Same file size as the original." : `${percent < 1 ? "Under 1" : percent}% ${after < before ? "smaller" : "larger"} than the original (${bytesLabel(before)} to ${bytesLabel(after)}).`;
}
function whyLarger({ source, value, format, kept }: Result) {
  if (value!.width * value!.height > value!.original.width * value!.original.height) return "It has more pixels.";
  if (kept && format === "png" && formatOfMime(source.type) === "webp") return "This browser saves WebP images as PNG, which takes more space. Choose JPEG if you don’t need transparency.";
  if (!kept && format && FORMAT_EXT[format] !== formatExtension(source)) return "Choose “Original” under Format, or lower the quality.";
  return "The original was already well compressed. Choose smaller dimensions" + (format === "png" ? " or another format." : " or a lower quality.");
}
const formatExtension = (file: File) => { const format = formatOfMime(file.type); return format && FORMAT_EXT[format]; };

export function ImageWorkspace({ heic = false }: { heic?: boolean }) {
  const [files, setFiles] = useState<File[]>([]);
  // HEIC conversion shares this workspace but keeps full size unless asked.
  const [options, setOptions] = useState<ResizeOptions>(heic ? { ...defaults, width: 100, height: 100 } : defaults);
  const [keepFormat, setKeepFormat] = useState(!heic);
  const [firstSize, setFirstSize] = useState<{ file: File; size: Size } | null>(null);
  const [plan, setPlan] = useState<{ from: Size; to: Size } | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [selected, setSelected] = useState(0);
  const [ratioMode, setRatioMode] = useState("unlocked");
  const [ratioWidth, setRatioWidth] = useState(4);
  const [ratioHeight, setRatioHeight] = useState(3);
  const [sizeUnit, setSizeUnit] = useState<SizeUnit>("KB");
  const [maximumEntry, setMaximumEntry] = useState("");
  const [maximumError, setMaximumError] = useState("");
  const [limitsOpen, setLimitsOpen] = useState(false);
  const maximumInput = useRef<HTMLInputElement>(null);
  const bytesUnit = sizeUnit === "KB" ? 1000 : 1_000_000;
  const job = useLocalJob();
  const result = results[selected];
  const original = useBlobUrl(result?.originalPreview);
  const output = useBlobUrl(result?.value?.blob);
  const entries = results.flatMap(({ name, value }) => value ? [{ name, input: value.blob }] : []);

  const [webp, setWebp] = useState(true);
  useEffect(() => {
    let active = true;
    void canCreateWebp().then(supported => {
      if (!active || supported) return;
      setWebp(false);
      setOptions(prev => prev.format === "webp" ? { ...prev, format: "jpeg" } : prev);
    });
    return () => { active = false; };
  }, []);

  const first = files[0];
  useEffect(() => {
    if (heic || !first) return;
    const abort = new AbortController();
    void displayedSize(first, abort.signal).then(size => { if (size && !abort.signal.aborted) setFirstSize({ file: first, size }); });
    return () => abort.abort();
  }, [heic, first]);

  const from = firstSize && firstSize.file === first ? firstSize.size : null;
  const ratio = ratioMode === "source" ? "source" as const : ratioMode === "custom" ? ratioWidth / ratioHeight : null;
  useEffect(() => {
    if (!from) return;
    let active = true;
    void import("@/core/image-encode/advanced-resize").then(({ plannedSize }) => {
      if (!active) return;
      // Half-typed numbers are normal while editing; Resize reports them if they are still there.
      try { setPlan({ from, to: plannedSize(from, { ...options, ratio }) }); } catch { setPlan(null); }
    }).catch(() => undefined);
    return () => { active = false; };
  }, [from, options, ratio]);
  const planned = plan && plan.from === from ? plan : null;

  /** Switching units keeps the size being described instead of reading 50% as 50 pixels. */
  async function changeUnit(unit: ResizeOptions["unit"]) {
    if (unit === "%") { update({ unit, width: 50, height: 50 }); return; }
    const target = planned?.to ?? { width: 1080, height: 1080 };
    update({ unit });
    const { pixelsInUnit } = await import("@/core/image-encode/advanced-resize");
    // Only fill in a value the visitor has not started to change.
    setOptions(prev => prev.unit !== unit || prev.width !== options.width || prev.height !== options.height ? prev
      : { ...prev, width: pixelsInUnit(target.width, unit, prev.dpi), height: pixelsInUnit(target.height, unit, prev.dpi) });
  }

  function update(patch: Partial<ResizeOptions>) {
    setOptions(prev => ({ ...prev, ...patch }));
    setResults([]);
    job.reset();
  }

  function changeMaximum(entry: string) {
    setMaximumEntry(entry);
    setMaximumError("");
    setResults([]);
    job.reset();
  }

  async function start() {
    setResults([]);
    setSelected(0);
    job.reset();
    let maximum: number | null;
    try {
      maximum = parseMaximumSize(maximumEntry, sizeUnit);
    } catch (cause) {
      setMaximumError((cause as Error).message);
      setLimitsOpen(true);
      requestAnimationFrame(() => maximumInput.current?.focus());
      return;
    }
    const limited = maximum !== null || options.minimum > 0;
    const values = await job.run(async (signal, progress) => {
      const engine = heic ? await import("@/core/conversion/native-heic") : await import("@/core/image-encode/resize-client");
      const next: Result[] = [];
      let outputBytes = 0;
      for (let index = 0; index < files.length; index++) {
        signal.throwIfAborted();
        const source = files[index];
        const format = keepFormat ? await sourceFormat(source, webp) : options.format;
        const name = source.name.replace(/\.[^.]+$/, "") + (heic ? "" : "-resized") + "." + FORMAT_EXT[format];
        try {
          const settings = { ...options, format, maximum, ratio, optimizePng: !heic };
          const report = (fraction: number) => progress((index + fraction) / files.length, `Image ${index + 1} of ${files.length}`);
          const value = "convertNativeHeic" in engine
            ? await engine.convertNativeHeic(source, settings, signal, report)
            : await engine.resizeLocal(source, settings, signal, report);
          outputBytes += value.blob.size;
          if (outputBytes > 120_000_000) throw new Error("The outputs exceed the safe batch memory budget. Process fewer images.");
          next.push({ source, name, format, kept: keepFormat, originalPreview: heic ? undefined : source, value, limited });
        } catch (cause) {
          signal.throwIfAborted();
          next.push({ source, name, error: cause instanceof Error ? cause.message : "Could not encode this image." });
        }
      }
      if (next.every(row => row.error)) job.setError("No image could be processed. Check the file messages below.");
      return next;
    }, { batch: files.length > 1, completed: values => values.some(row => row.value), ready: values => {
      const encoded = values.flatMap(row => row.value ?? []);
      const missed = encoded.filter(value => !value.meetsRange).length;
      const larger = heic ? 0 : values.filter(grew).length;
      if (!encoded.length) return "";
      return `${encoded.length} of ${values.length} ${values.length === 1 ? "image" : "images"} ready to download.${missed ? ` ${missed} outside the requested size range.` : ""}${larger ? values.length === 1 ? " The file is larger than the original." : ` ${larger} larger than the original.` : ""}`;
    } });
    if (values) setResults(values);
  }

  return <div className="grid items-start gap-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
    <div className={panel + " grid content-start gap-4"}>
      <FileDrop multiple label={heic ? "Choose HEIC files" : "Choose images"} hint={heic ? "HEIC/HEIF still images · up to 12" : "JPEG, PNG or WebP · up to 12"} accept={heic ? ".heic,.heif,image/heic,image/heif" : PHOTO_ACCEPT}
        disabled={job.busy} onFiles={incoming => {
          try { setFiles(addLocalFiles(files, incoming, 12)); if (incoming.length) trackAnalyticsEvent("tool_file_added"); setResults([]); job.reset(); }
          catch (cause) { job.setError((cause as Error).message); }
        }} />
      {heic && <p className={muted}>Requires native HEIC image decoding, typically available in recent Safari on supported Apple devices.</p>}
      <fieldset disabled={job.busy} className="grid min-w-0 gap-4">
        {!heic && <>
          <Field label="Preset"><select className={control} defaultValue="" onChange={event => {
            const preset = presets[event.target.value];
            if (preset) { update({ ...defaults, ...preset }); setKeepFormat(false); changeMaximum(preset.maximum ? formatSizeLimit(preset.maximum, sizeUnit) : ""); if (preset.maximum) setLimitsOpen(true); setRatioMode(preset.ratio === "source" ? "source" : "unlocked"); }
          }}><option value="">Custom settings</option>{Object.keys(presets).map(name => <option key={name}>{name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Unit"><select className={control} value={options.unit} onChange={event => void changeUnit(event.target.value as ResizeOptions["unit"])}>
              <option value="px">Pixels</option><option value="%">Percentage</option><option value="cm">Centimetres</option><option value="mm">Millimetres</option><option value="in">Inches</option>
            </select></Field>
            <Field label={options.unit === "%" ? "Scale (%)" : "Width"}><input className={control} type="number" min="0.01" step="any" value={options.width || ""} onChange={event => update({ width: Number(event.target.value) })} /></Field>
            {options.unit !== "%" && <>
              <Field label="Aspect ratio"><select className={control} value={ratioMode} onChange={event => { setRatioMode(event.target.value); setResults([]); }}>
                <option value="unlocked">Unlocked</option><option value="source">Lock to original</option><option value="custom">Custom ratio</option>
              </select></Field>
              {ratioMode === "unlocked" && <Field label="Height"><input className={control} type="number" min="0.01" step="any" value={options.height || ""} onChange={event => update({ height: Number(event.target.value) })} /></Field>}
              {ratioMode === "custom" && <>
                <Field label="Ratio width"><input className={control} type="number" min="0.01" step="any" value={ratioWidth || ""} onChange={event => { setRatioWidth(Number(event.target.value)); setResults([]); }} /></Field>
                <Field label="Ratio height"><input className={control} type="number" min="0.01" step="any" value={ratioHeight || ""} onChange={event => { setRatioHeight(Number(event.target.value)); setResults([]); }} /></Field>
              </>}
              {options.unit !== "px" && <Field label="DPI for sizing"><input className={control} type="number" min={36} max={1200} value={options.dpi || ""} onChange={event => update({ dpi: Number(event.target.value) })} /></Field>}
            </>}
          </div>
          {first && planned && <p className={muted} data-testid="resize-plan">{files.length > 1 ? "First image" : "Dimensions"}: {planned.from.width} × {planned.from.height} → <strong className="font-semibold text-ink">{planned.to.width} × {planned.to.height} px</strong>{planned.from.width === planned.to.width && planned.from.height === planned.to.height ? " (no change)" : planned.to.width * planned.to.height > planned.from.width * planned.from.height ? " (enlarged, so expect a larger file)" : ""}</p>}
          {options.unit !== "%" && <Field label="Fit mode" hint={modes[options.mode]}>
            <select className={control} value={options.mode} onChange={event => update({ mode: event.target.value as ResizeOptions["mode"] })}>
              <option value="fit">Fit inside</option><option value="fill">Fill with padding</option><option value="crop">Crop to fill</option><option value="stretch">Stretch</option>
            </select>
          </Field>}
          {options.unit !== "%" && options.unit !== "px" && <p className={muted}>DPI determines the output pixel count. JPEG and PNG include print density. For WebP, set the physical size in the print dialog.</p>}
        </>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Format"><select className={control} value={keepFormat ? "source" : options.format} onChange={event => {
            const same = event.target.value === "source";
            setKeepFormat(same);
            update(same ? {} : { format: event.target.value as OutputFormat });
          }}>
            {!heic && <option value="source">Original</option>}
            <option value="jpeg">JPEG</option><option value="png">PNG</option>{webp && <option value="webp">WebP</option>}
          </select></Field>
          {(keepFormat || options.format !== "png") && <Field label="Quality (%)"><input className={control} type="number" min={50} max={100} value={Math.round(options.quality * 100) || ""} onChange={event => update({ quality: Number(event.target.value) / 100 })} /></Field>}
          {!keepFormat && options.format === "jpeg" && <Field label="JPEG background"><input className={control} type="color" value={options.background} onChange={event => update({ background: event.target.value })} /></Field>}
        </div>
        {keepFormat && <p className={muted}>Quality applies to JPEG and WebP. PNG stays lossless and keeps transparency.</p>}
        {!webp && <p className={muted}>This browser cannot create WebP files, so JPEG and PNG are available.{keepFormat ? " WebP images are saved as PNG." : ""}</p>}
        {!heic && <details className="rounded-lg border border-line p-3" open={limitsOpen} onToggle={event => setLimitsOpen(event.currentTarget.open)}>
          <summary className="cursor-pointer font-medium">File-size requirements</summary>
          <div className="mt-3 grid gap-3">
            <div className="flex flex-wrap gap-1.5">{[20, 50, 100].map(target => <Button variant="secondary" key={target} onClick={() => { setSizeUnit("KB"); update({ minimum: 0 }); changeMaximum(String(target)); }}>{target} KB</Button>)}</div>
            <div className="grid grid-cols-2 items-start gap-3">
              <Field label="Minimum"><input className={control} type="number" min="0" step="any" value={options.minimum / bytesUnit || ""} placeholder="None" onChange={event => update({ minimum: Math.ceil(Number(event.target.value) * bytesUnit) })} /></Field>
              <Field label="Maximum" error={maximumError}><input ref={maximumInput} className={control} type="text" inputMode="decimal" autoComplete="off" value={maximumEntry} placeholder="None" onChange={event => changeMaximum(event.target.value)} /></Field>
            </div>
            <Field label="File-size unit"><select className={control} value={sizeUnit} onChange={event => {
              const next = event.target.value as SizeUnit;
              const entry = convertSizeEntry(maximumEntry, sizeUnit, next);
              setSizeUnit(next);
              // An unchanged entry now means a different limit, so results for the old one no longer apply.
              if (entry === maximumEntry && entry.trim()) changeMaximum(entry);
              else setMaximumEntry(entry);
            }}><option value="KB">KB</option><option value="MB">MB</option></select></Field>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={options.reduceDimensions} onChange={event => update({ reduceDimensions: event.target.checked })} />Allow smaller dimensions to meet the maximum</label>
          </div>
        </details>}
      </fieldset>
      <Button variant="dark" disabled={!files.length || job.busy} onClick={() => void start()}>{heic ? "Convert images" : "Resize images"}</Button>
      <ResultCue job={job} target="image-results" />
    </div>
    <section id="image-results" aria-label="Image results" className={panel + " grid scroll-mt-20 content-start gap-4"}>
      <h2 className="t-h3">Images and results</h2>
      <fieldset disabled={job.busy} className="min-w-0"><FileList files={files} onRemove={index => { setFiles(files.filter((_, i) => i !== index)); setResults([]); job.reset(); }} /></fieldset>
      <JobStatus job={job} />
      {results.length > 0 ? <>
        <ul className="grid gap-2">
          {results.map((row, index) => <li key={index} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line p-2">
            <div className="min-w-0 flex-1">
              <button type="button" aria-pressed={selected === index} className="min-h-9 max-w-full break-all text-left text-sm font-semibold text-accent-ink underline underline-offset-4" onClick={() => setSelected(index)}>{row.source.name}</button>
              {row.value && <p className={row.value.meetsRange ? muted : "text-sm leading-relaxed text-error"}>{row.value.width} × {row.value.height} px · {row.value.blob.size.toLocaleString("en-US")} bytes · {row.value.meetsRange ? row.limited ? "Within size requirements" : "Ready" : "Outside requested size range"}{row.value.dimensionReduced ? " · dimensions reduced" : ""}{row.value.convertedToSrgb ? " · colours converted to sRGB" : ""}</p>}
              {!heic && row.value && <p className={grew(row) ? "text-sm font-medium text-warning" : muted} data-testid="resize-size-change">{sizeChange(row.source.size, row.value.blob.size)}{grew(row) && ` ${whyLarger(row)}`}</p>}
              {row.value && !row.value.meetsRange && row.format === "png" && <p className={muted}>PNG has no quality setting. Choose JPEG or WebP, or allow smaller dimensions, to reach a size limit.</p>}
              {row.error && <p className="text-sm text-error">{row.error}</p>}
            </div>
            {row.value && <DownloadButton blob={row.value.blob} name={row.name} />}
          </li>)}
        </ul>
        {result?.value && output && <div className={heic ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
          {!heic && original && <figure><div className={rasterStage}><img src={original} alt="Original image" className="max-h-64 max-w-full object-contain" /></div><figcaption className={muted}>{result.value.original.width} × {result.value.original.height} px · Original · {bytesLabel(result.source.size)}</figcaption></figure>}
          <figure><div className={rasterStage}><img src={output} alt="Encoded image" className="max-h-64 max-w-full object-contain" /></div><figcaption className={muted}>{result.value.width} × {result.value.height} px · Output · {bytesLabel(result.value.blob.size)}</figcaption></figure>
        </div>}
        <ZipDownload entries={entries} name={heic ? "converted-photos.zip" : "resized-images.zip"} />
      </> : !job.busy && <div className={rasterStage}><p className={muted}>{files.length ? "Apply your settings to check the encoded results here." : "Add an image to get started."}</p></div>}
    </section>
  </div>;
}

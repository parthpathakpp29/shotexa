"use client";
/* eslint-disable @next/next/no-img-element -- Local Blob previews are rendered directly in the browser. */

import { ArrowDown, ArrowUp, Download, File, Upload, X } from "lucide-react";
import { cloneElement, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { trackAnalyticsEvent } from "@/lib/analytics";
import type { ArchiveEntry } from "@/core/archive/zip";

export const control = "min-h-11 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60";
export const panel = "min-w-0 rounded-xl border border-line bg-surface p-4 sm:p-5";
export const muted = "text-sm leading-relaxed text-ink-2";
export const rasterStage = "flex min-h-44 items-center justify-center rounded-lg border border-line bg-surface-2 p-3";

const subscribe = () => () => undefined;
const clientReady = () => true;
const serverReady = () => false;
export function useWorkspaceReady() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}

type FieldControl = { id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean };
export function Field({ label, children, hint, error }: { label: string; children: ReactElement<FieldControl>; hint?: string; error?: string }) {
  const id = useId();
  const describedBy = [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ") || undefined;
  return <div className="grid min-w-0 gap-1.5 text-sm font-medium">
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
    {hint && <span className={muted} id={id + "-hint"}>{hint}</span>}
    {error && <span role="alert" className="text-sm text-error" id={id + "-error"}>{error}</span>}
  </div>;
}

export function FileDrop({ label, hint, accept, multiple, disabled, onFiles }: {
  label: string; hint: string; accept: string; multiple?: boolean; disabled?: boolean; onFiles(files: File[]): void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const ready = useWorkspaceReady();
  return <div
    className={`flex flex-wrap items-center justify-center gap-3 rounded-xl border border-dashed p-4 sm:justify-start ${dragging ? "border-accent bg-accent-soft" : "border-line bg-surface-2"}`}
    onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }}
    onDragLeave={() => setDragging(false)}
    onDrop={event => { event.preventDefault(); setDragging(false); if (!disabled) onFiles(Array.from(event.dataTransfer.files)); }}>
    <input ref={ref} type="file" hidden aria-label={label} accept={accept} multiple={multiple} disabled={disabled}
      onChange={event => { onFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ""; }} />
    <Button type="button" variant="dark" disabled={!ready || disabled} onClick={() => ref.current?.click()}><Upload className="size-4" aria-hidden />{label}</Button>
    <p className={muted}>{hint}</p>
  </div>;
}

export const MAX_BATCH_BYTES = 100_000_000;
export function addLocalFiles(prior: readonly File[], incoming: readonly File[], max: number) {
  const all = [...prior, ...incoming];
  if (all.length > max) throw new Error(`Choose up to ${max} files at a time.`);
  if (all.reduce((total, file) => total + file.size, 0) > MAX_BATCH_BYTES) throw new Error("Keep the combined input under 100 MB.");
  return all;
}

export function FileList({ files, onRemove }: { files: File[]; onRemove(index: number): void }) {
  if (!files.length) return null;
  return <ul aria-label="Selected files" className="max-h-48 divide-y divide-line overflow-y-auto">
    {files.map((file, index) => <li key={index} className="flex min-w-0 items-center gap-2 py-1.5 text-sm">
      <File aria-hidden className="size-4 shrink-0 text-accent-ink" />
      <span className="min-w-0 flex-1 truncate" title={file.name}>{file.name}</span>
      <span className="shrink-0 tabular-nums text-ink-3">{bytesLabel(file.size)}</span>
      <Button variant="ghost" className="min-h-11 min-w-11 p-0" aria-label={`Remove ${file.name}`} onClick={() => onRemove(index)}><X className="size-4" aria-hidden /></Button>
    </li>)}
  </ul>;
}

export function bytesLabel(bytes: number) {
  return bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${(bytes / 1000).toFixed(2)} KB` : `${(bytes / 1_000_000).toFixed(2)} MB`;
}

export function useBlobUrl(blob?: Blob) {
  const [entry, setEntry] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const pending = setTimeout(() => setEntry({ blob, url }), 0);
    return () => { clearTimeout(pending); URL.revokeObjectURL(url); };
  }, [blob]);
  return entry?.blob === blob ? entry?.url : undefined;
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Defer revocation until the browser has consumed the download.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function DownloadButton({ blob, name, children = "Download" }: { blob: Blob; name: string; children?: ReactNode }) {
  return <Button type="button" variant="secondary" onClick={() => saveBlob(blob, name)}><Download className="size-4" aria-hidden />{children}</Button>;
}

type JobProgress = (fraction: number, message?: string) => void;
export function useLocalJob() {
  const active = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<{ fraction: number; message: string }>();
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState("");
  const [error, setError] = useState("");
  useEffect(() => () => { active.current?.abort(); }, []);

  async function run<T>(work: (signal: AbortSignal, progress: JobProgress) => Promise<T>, options?: { track?: boolean; batch?: boolean; completed?(value: T): boolean; ready?(value: T): string }) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setError("");
    setMessage("");
    setReady("");
    setProgress({ fraction: 0, message: "Starting…" });
    const track = options?.track !== false;
    if (track) {
      trackAnalyticsEvent("processing_started");
      if (options?.batch) trackAnalyticsEvent("batch_started");
    }
    try {
      const value = await work(controller.signal, (fraction, label = "Processing locally…") => {
        if (!controller.signal.aborted) setProgress({ fraction: Math.min(1, Math.max(0, fraction)), message: label });
      });
      controller.signal.throwIfAborted();
      if (track) trackAnalyticsEvent(options?.completed && !options.completed(value) ? "processing_failed" : "processing_completed");
      setReady(options?.ready?.(value) ?? "");
      setMessage("Finished.");
      return value;
    } catch (cause) {
      if (controller.signal.aborted) setMessage("Cancelled.");
      else {
        setError(cause instanceof Error ? cause.message : "Processing failed. Try a smaller file.");
        if (track) trackAnalyticsEvent("processing_failed");
      }
    } finally {
      active.current = null;
      setProgress(undefined);
    }
  }

  /** Clears the last outcome once the settings or files it describes have changed. */
  const reset = () => { setMessage(""); setReady(""); setError(""); };
  return { run, reset, progress, message, ready, error, setError, cancel: () => active.current?.abort(), busy: Boolean(progress) };
}

export function JobStatus({ job }: { job: ReturnType<typeof useLocalJob> }) {
  const id = useId();
  return <>
    {job.progress && <div className="flex flex-wrap items-center gap-3 rounded-md bg-surface-2 p-3">
      <div className="min-w-40 flex-1">
        <span id={id} className={muted} role="status">{job.progress.message}</span>
        <progress aria-labelledby={id} value={job.progress.fraction} max={1} className="block h-2 w-full accent-accent" />
      </div>
      <Button type="button" variant="secondary" onClick={job.cancel}>Cancel</Button>
    </div>}
    {job.error && <p role="alert" className="rounded-md border border-line bg-surface-2 p-3 text-sm font-medium text-error wrap-anywhere">{job.error}</p>}
    {!job.progress && job.message && <p role="status" className={job.ready ? "text-sm font-medium text-ink" : "sr-only"}>{job.ready || job.message}</p>}
  </>;
}

/** On narrow screens results sit below the settings, so this points to them without moving focus. */
export function ResultCue({ job, target }: { job: ReturnType<typeof useLocalJob>; target: string }) {
  if (job.progress || !job.ready) return null;
  return <a href={"#" + target} className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-accent-ink underline underline-offset-4 md:hidden">View results</a>;
}

export function ZipDownload({ entries, name, disabled }: { entries: ArchiveEntry[]; name: string; disabled?: boolean }) {
  const job = useLocalJob();
  if (entries.length < 2) return null;
  return <div className="grid gap-2">
    <Button variant="secondary" disabled={disabled || job.busy} onClick={async () => {
      const archive = await job.run(async (signal, onProgress) => {
        const { createZip } = await import("@/core/archive/zip");
        return createZip(entries, { signal, onProgress });
      }, { track: false });
      if (archive) saveBlob(archive.blob, name);
    }}><Download className="size-4" aria-hidden />Download ZIP</Button>
    <JobStatus job={job} />
  </div>;
}

export function PageOrder<T extends { id: string; label: string; preview?: Blob }>({ pages, onChange, actions }: {
  pages: T[]; onChange(pages: T[]): void; actions?(page: T): ReactNode;
}) {
  const dragged = useRef<string | null>(null);
  function move(from: number, to: number) {
    if (from < 0 || to < 0 || to >= pages.length || from === to) return;
    const updated = [...pages];
    updated.splice(to, 0, updated.splice(from, 1)[0]);
    onChange(updated);
  }
  return <ol aria-label="Page order" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {pages.map((page, index) => <li key={page.id} draggable
      onDragStart={event => { dragged.current = page.id; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", "page"); }}
      onDragEnd={() => { dragged.current = null; }}
      onDragOver={event => { if (dragged.current) event.preventDefault(); }}
      onDrop={event => { if (dragged.current) { event.preventDefault(); move(pages.findIndex(item => item.id === dragged.current), index); dragged.current = null; } }}
      className="grid min-w-0 gap-2 rounded-lg border border-line p-2">
      <PageThumbnail preview={page.preview} />
      <span className="truncate px-2 text-sm font-medium" title={page.label}>{index + 1}. {page.label}</span>
      <div className="flex flex-wrap gap-1">
        <Button variant="ghost" className="min-h-11 min-w-11 p-0" disabled={index === 0} aria-label={`Move page ${index + 1} earlier`} onClick={() => move(index, index - 1)}><ArrowUp aria-hidden className="size-4" /></Button>
        <Button variant="ghost" className="min-h-11 min-w-11 p-0" disabled={index === pages.length - 1} aria-label={`Move page ${index + 1} later`} onClick={() => move(index, index + 1)}><ArrowDown aria-hidden className="size-4" /></Button>
        {actions?.(page)}
        <Button variant="ghost" className="min-h-11 min-w-11 p-0" aria-label={`Remove page ${index + 1}`} onClick={() => onChange(pages.filter(item => item.id !== page.id))}><X aria-hidden className="size-4" /></Button>
      </div>
    </li>)}
  </ol>;
}

export function PageThumbnail({ preview }: { preview?: Blob }) {
  const url = useBlobUrl(preview);
  return <div className="flex h-32 items-center justify-center overflow-hidden rounded-md bg-surface-2">
    {url ? <img src={url} loading="lazy" alt="Page preview" className="size-full object-contain" /> : <File className="size-8 text-ink-3" aria-hidden />}
  </div>;
}

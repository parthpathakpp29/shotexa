"use client";
/* eslint-disable @next/next/no-img-element -- Generated previews are private Blob URLs. */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PHOTO_ACCEPT } from "@/core/image-encode/photo-input";
import { buildPayload, emptyPayload, parseQrCsv, PAYLOAD_LABELS, webDestination, type PayloadFields, type PayloadType } from "@/core/qr/payload";
import type { QrDesign, QrImage } from "@/core/qr/qr-image";
import { control, DownloadButton, Field, FileDrop, JobStatus, muted, panel, rasterStage, saveBlob, useBlobUrl, useLocalJob, useWorkspaceReady } from "./local-workspace";
import { startToolProcessing, trackAnalyticsEvent } from "@/lib/analytics";

const defaultDesign: QrDesign = { foreground: "#101828", background: "#ffffff", shape: "square", correction: "medium", pixels: 768 };
const primaryLabel: Record<PayloadType, string> = { url: "Website URL", text: "Text", wifi: "Network name", email: "Email address", phone: "Phone number", sms: "Phone number", whatsapp: "Phone number with country code", contact: "Full name", upi: "UPI ID" };
const secondaryLabel: Partial<Record<PayloadType, string>> = { wifi: "Wi-Fi password", email: "Subject (optional)", contact: "Phone number (optional)", upi: "Payee name" };
const messageLabel: Partial<Record<PayloadType, string>> = { email: "Email body (optional)", sms: "SMS message (optional)", whatsapp: "Message (optional)", contact: "Email address (optional)", upi: "Amount in INR (optional)" };

type BulkCode = { name: string; image: QrImage };

export function QrGenerator() {
  const [type, setType] = useState<PayloadType>("url");
  const [fields, setFields] = useState(emptyPayload);
  const [design, setDesign] = useState(defaultDesign);
  const [current, setCurrent] = useState<{ type: PayloadType; fields: PayloadFields; design: QrDesign; image?: QrImage; error?: string }>();
  const [bulk, setBulk] = useState<BulkCode[]>([]);
  const [csv, setCsv] = useState<File>();
  const made = useRef(false);
  const job = useLocalJob();
  const interactive = useWorkspaceReady();
  const preview = useBlobUrl(current?.image?.png);
  const ready = current?.type === type && current.fields === fields && current.design === design;
  const image = ready ? current?.image : undefined;
  const pending = !ready && Boolean(fields.primary.trim());
  const touch = () => setBulk([]);
  function edit(patch: Partial<PayloadFields>) { touch(); setFields(value => ({ ...value, ...patch })); }
  function styling(patch: Partial<QrDesign>) { touch(); setDesign(value => ({ ...value, ...patch })); }
  useEffect(() => {
    if (!fields.primary.trim()) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => {
      void (async () => {
        const value = buildPayload(type, fields);
        const { generateQr } = await import("@/core/qr/qr-image");
        const image = await generateQr(value, design, signal);
        if (signal.aborted) return;
        setCurrent({ type, fields, design, image });
        // The code redraws with every keystroke, so only the first working one of a visit is reported.
        if (image.valid && !made.current) { made.current = true; startToolProcessing()("completed"); }
      })().catch(error => { if (!signal.aborted) setCurrent({ type, fields, design, error: error instanceof Error ? error.message : "Could not make the QR code." }); });
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [type, fields, design]);

  async function createBatch() {
    if (!csv) return;
    setBulk([]);
    const images = await job.run(async (signal, progress) => {
      if (csv.size > 150_000) throw new Error("Choose a CSV under 150 KB.");
      const rows = parseQrCsv(await csv.text());
      const { generateQr } = await import("@/core/qr/qr-image");
      const output: BulkCode[] = [];
      let retained = 0;
      for (const [index, row] of rows.entries()) {
        signal.throwIfAborted();
        const image = await generateQr(row.payload, design, signal).catch(error => {
          signal.throwIfAborted();
          throw new Error(`CSV row ${index + 2}: ${(error as Error).message}`);
        });
        if (!image.valid) throw new Error(`CSV row ${index + 2} did not pass the scan check. Try square modules or remove the logo.`);
        retained += image.png.size + image.svg.size;
        if (retained > 65_000_000) throw new Error("This batch exceeds the output budget. Use fewer rows or a smaller export size.");
        output.push({ name: row.name, image });
        progress((index + 1) / rows.length, `Validating QR code ${index + 1} of ${rows.length}`);
        await new Promise<void>(resolve => setTimeout(resolve, 0));
      }
      return output;
    }, { batch: true });
    if (images) setBulk(images);
  }

  async function print(codes: { name: string; png: Blob }[], name: string) {
    const blob = await job.run(async (signal) => {
      const { printQrSheet } = await import("@/core/qr/qr-image");
      return printQrSheet(codes, signal);
    }, { track: false });
    if (blob) saveBlob(blob, name);
  }

  return <div className="grid items-start gap-4 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
    <div className={panel + " grid content-start gap-4"}>
      <fieldset disabled={!interactive || job.busy} className="grid min-w-0 gap-4">
        <Field label="QR content"><select className={control} value={type} onChange={event => { touch(); setType(event.target.value as PayloadType); setFields(emptyPayload); }}>
          {Object.entries(PAYLOAD_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></Field>
        <Field label={primaryLabel[type]}>
          {type === "text" ? <textarea className={control} rows={3} maxLength={1000} value={fields.primary} onChange={event => edit({ primary: event.target.value })} />
            : <input className={control} maxLength={1000} value={fields.primary} placeholder={type === "url" ? "https://example.com" : undefined} inputMode={["sms", "phone", "whatsapp"].includes(type) ? "tel" : type === "email" ? "email" : "text"} onChange={event => edit({ primary: event.target.value })} />}
        </Field>
        {type === "wifi" && <>
          <Field label="Wi-Fi security"><select className={control} value={fields.security} onChange={event => edit({ security: event.target.value })}>
            <option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">Open network</option>
          </select></Field>
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={fields.hidden} onChange={event => edit({ hidden: event.target.checked })} />Hidden network</label>
        </>}
        {secondaryLabel[type] && (type !== "wifi" || fields.security !== "nopass") && <Field label={secondaryLabel[type]!}>
          <input className={control} type={type === "wifi" ? "password" : "text"} autoComplete="off" maxLength={250} value={fields.secondary} onChange={event => edit({ secondary: event.target.value })} />
        </Field>}
        {messageLabel[type] && <Field label={messageLabel[type]!}><input className={control} maxLength={500} value={fields.message} onChange={event => edit({ message: event.target.value })} /></Field>}
        {type === "upi" && <p className={muted}>Check the recipient in your UPI app before confirming a payment. Shotexa cannot verify the account holder.</p>}
      </fieldset>
      <details className="rounded-lg border border-line p-3">
        <summary className="cursor-pointer font-medium">Customize appearance</summary>
        <fieldset disabled={!interactive || job.busy} className="mt-3 grid min-w-0 grid-cols-2 gap-3">
          <Field label="Foreground"><input className={control} type="color" value={design.foreground} onChange={event => styling({ foreground: event.target.value })} /></Field>
          <Field label="Background"><input className={control} type="color" value={design.background} onChange={event => styling({ background: event.target.value })} /></Field>
          <Field label="Module shape"><select className={control} value={design.shape} onChange={event => styling({ shape: event.target.value as QrDesign["shape"] })}>
            <option value="square">Square</option><option value="dots">Dots</option><option value="rounded">Rounded</option>
          </select></Field>
          <Field label="Error correction"><select className={control} value={design.logo ? "high" : design.correction} disabled={Boolean(design.logo)} onChange={event => styling({ correction: event.target.value as QrDesign["correction"] })}>
            <option value="medium">Medium</option><option value="quartile">Quartile</option><option value="high">High</option>
          </select></Field>
          <Field label="Export size"><select className={control} value={design.pixels} onChange={event => styling({ pixels: Number(event.target.value) })}>
            <option value={512}>About 512 px</option><option value={768}>About 768 px</option><option value={1024}>About 1,024 px</option>
          </select></Field>
        </fieldset>
        <div className="mt-3 grid gap-2">
          <FileDrop label="Add logo" hint="Optional · raster image under 2 MB" accept={PHOTO_ACCEPT} disabled={job.busy} onFiles={files => { if (files[0]) styling({ logo: files[0] }); }} />
          {design.logo && <Button variant="secondary" disabled={job.busy} onClick={() => styling({ logo: undefined })}>Remove logo</Button>}
        </div>
      </details>
    </div>
    <section className={panel + " grid content-start gap-4"} aria-label="QR preview and export">
      <h2 className="t-h3">Preview and export</h2>
      <div className={rasterStage + " min-h-60"}>
        {image && preview ? <img src={preview} alt="Generated QR code" width={image.width} height={image.width} className="h-auto w-full max-w-64 rounded-md [image-rendering:pixelated]" />
          : <p className={muted}>{pending ? "Checking QR design…" : "Enter content to preview a static code."}</p>}
      </div>
      {ready && current?.error && <p role="alert" className="text-sm text-error">{current.error}</p>}
      {image && <p role="status" className={image.valid ? muted : "text-sm text-error"}>{image.valid ? `Scan check passed · ${image.width} × ${image.width} px. Test a physical proof before printing.` : "This design did not scan. Use square modules, more contrast or a smaller logo."}</p>}
      {image?.valid && <div className="flex flex-wrap gap-2">
        <DownloadButton blob={image.png} name="shotexa-qr.png">PNG</DownloadButton>
        <DownloadButton blob={image.svg} name="shotexa-qr.svg">SVG</DownloadButton>
        <Button variant="secondary" disabled={job.busy} onClick={() => void print([{ name: "", png: image.png }], "shotexa-qr.pdf")}>Print PDF</Button>
      </div>}
      <div className="grid gap-3 border-t border-line pt-4">
        <h3 className="t-h3">Bulk QR from CSV</h3>
        <p className={muted}>Use a header of name,payload and up to 60 rows. Each row encodes its payload directly and uses the design above.</p>
        <FileDrop label="Choose CSV" hint={csv?.name ?? "Two columns · UTF-8"} accept=".csv,text/csv" disabled={job.busy} onFiles={files => { setCsv(files[0]); if (files[0]) trackAnalyticsEvent("tool_file_added"); setBulk([]); }} />
        <div className="flex flex-wrap gap-2">
          <Button variant="dark" disabled={!csv || job.busy} onClick={() => void createBatch()}>Generate batch</Button>
          {bulk.length > 0 && <>
            <Button variant="secondary" disabled={job.busy} onClick={async () => {
              const blob = await job.run(async (signal, onProgress) => {
                const { createZip } = await import("@/core/archive/zip");
                return (await createZip(bulk.flatMap(code => [
                  { name: code.name + ".png", input: code.image.png }, { name: code.name + ".svg", input: code.image.svg },
                ]), { signal, onProgress })).blob;
              }, { track: false });
              if (blob) saveBlob(blob, "shotexa-qr-codes.zip");
            }}>Download ZIP</Button>
            <Button variant="secondary" disabled={job.busy} onClick={() => void print(bulk.map(code => ({ name: code.name, png: code.image.png })), "shotexa-qr-sheet.pdf")}>Print sheet</Button>
          </>}
        </div>
        {bulk.length > 0 && <p role="status" className={muted}>{bulk.length} codes passed the scan check.</p>}
        <JobStatus job={job} />
      </div>
    </section>
  </div>;
}

export function QrScanner() {
  const [decoded, setDecoded] = useState<string>();
  const [camera, setCamera] = useState<"off" | "requesting" | "running">("off");
  const [copied, setCopied] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const controller = useRef<AbortController | null>(null);
  const job = useLocalJob();
  const interactive = useWorkspaceReady();
  useEffect(() => () => {
    controller.current?.abort();
    stream.current?.getTracks().forEach(track => track.stop());
  }, []);

  function stop() {
    controller.current?.abort();
    controller.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCamera("off");
  }

  async function start() {
    if (controller.current) return;
    if (!navigator.mediaDevices?.getUserMedia) { job.setError("Camera access requires HTTPS and a browser with media permission support."); return; }
    const abort = new AbortController();
    controller.current = abort;
    const finish = startToolProcessing("camera-scan");
    abort.signal.addEventListener("abort", () => finish("cancelled"));
    setDecoded(undefined);
    setCopied(false);
    job.setError("");
    setCamera("requesting");
    try {
      const { scanQrPixels } = await import("@/core/qr/qr-image");
      abort.signal.throwIfAborted();
      const requested = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
      if (abort.signal.aborted) { requested.getTracks().forEach(track => track.stop()); return; }
      stream.current = requested;
      const frame = video.current;
      if (!frame) { stop(); return; }
      frame.srcObject = requested;
      await frame.play();
      abort.signal.throwIfAborted();
      setCamera("running");
      requested.getVideoTracks().forEach(track => track.addEventListener("ended", () => { if (!abort.signal.aborted) stop(); }, { once: true }));
      while (!abort.signal.aborted) {
        const payload = await scanQrPixels(frame, frame.videoWidth, frame.videoHeight, 960);
        if (abort.signal.aborted) return;
        if (payload !== null) { finish("completed"); setDecoded(payload); stop(); return; }
        await new Promise<void>(resolve => setTimeout(resolve, 210));
      }
    } catch (error) {
      if (abort.signal.aborted) return;
      finish("failed", error);
      stop();
      job.setError(error instanceof DOMException && error.name === "NotAllowedError"
        ? "Camera permission was denied. Enable permission in your browser or choose a screenshot."
        : "The camera is unavailable. Close other apps using it, or choose an image.");
    }
  }

  const destination = decoded === undefined ? null : webDestination(decoded);
  return <div className="grid gap-4 lg:grid-cols-2">
    <div className={panel + " grid content-start gap-4"}>
      <FileDrop label="Choose an image" hint="Screenshot or photo · JPEG, PNG, WebP" accept={PHOTO_ACCEPT} disabled={job.busy || camera !== "off"} onFiles={async files => {
        if (!files[0]) return;
        trackAnalyticsEvent("tool_file_added");
        setDecoded(undefined);
        setCopied(false);
        const result = await job.run(async signal => {
          const { scanQrPhoto } = await import("@/core/qr/qr-image");
          const payload = await scanQrPhoto(files[0], signal);
          if (payload === null) throw new Error("No readable QR code found. Include the complete code and its border, then try a sharper crop.");
          return payload;
        });
        if (result !== undefined) setDecoded(result);
      }} />
      <div className="flex flex-wrap items-center gap-3">
        {camera === "off" ? <Button variant="dark" disabled={!interactive || job.busy} onClick={() => void start()}>Start camera</Button>
          : <Button variant="secondary" onClick={stop}>Stop camera</Button>}
        <p className={muted} role="status">{camera === "requesting" ? "Waiting for camera permission…" : camera === "running" ? "Point the camera at one code." : "Camera access is optional."}</p>
      </div>
      <video ref={video} muted playsInline aria-label="Camera preview" hidden={camera !== "running"} className="aspect-video w-full rounded-md bg-dark object-contain" />
      <JobStatus job={job} />
    </div>
    <section className={panel + " grid content-start gap-3"} aria-label="Decoded QR result">
      <h2 className="t-h3">Decoded content</h2>
      {decoded !== undefined ? <>
        {destination && <p className="break-all text-sm font-medium">Destination host <span className="ml-1 font-mono">{destination.host}</span></p>}
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-md border border-line bg-surface-2 p-3 text-sm" tabIndex={0}>{decoded}</pre>
        <Button variant="secondary" onClick={async () => {
          try { await navigator.clipboard.writeText(decoded); trackAnalyticsEvent("tool_result_copied"); setCopied(true); }
          catch { job.setError("Clipboard access was unavailable. Select and copy the text above."); }
        }}>{copied ? "Copied" : "Copy text"}</Button>
      </> : <p className={muted}>Your scanned result will appear here. Links and payment requests are shown as text.</p>}
    </section>
  </div>;
}

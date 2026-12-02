"use client";

import Image from "next/image";
import { useEffect, useImperativeHandle, useRef, useState, type ChangeEvent, type Ref } from "react";
import { Download, Flower2, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { OCCASIONS, selectWeddingTemplate, PRINT_SIZES, WEDDING_TEMPLATES, starterDraft, templateById, type Occasion, type PrintSize, type WeddingDraft } from "@/core/wedding/catalog";
import { exportWedding, releaseCanvas, renderWedding, weddingPhoto } from "@/core/wedding/render";
import { modernLayout } from "@/core/wedding/modern";
import { featuredWeddingTemplate, orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import type { WeddingPhotos } from "@/core/wedding/photos";
import { useWeddingPhotoSlots,WeddingPhotoSlotControls } from "./wedding-photo-controls";
import styles from "./wedding.module.css";

export interface WeddingEditorHandle { chooseTemplate(id: string): void }
export function WeddingEditor({ initialOccasion, ref }: { initialOccasion: Occasion; ref?: Ref<WeddingEditorHandle> }) {
  const [draft, setDraft] = useState(() => starterDraft(initialOccasion,"en",featuredWeddingTemplate(initialOccasion).id));
  const [size, setSize] = useState<PrintSize>(initialOccasion === "Welcome Board" ? "a3" : "invitation");
  const [format, setFormat] = useState<"png" | "jpg" | "pdf">("png");
  const [photo, setPhoto] = useState<HTMLCanvasElement>();
  const [previewState, setPreviewState] = useState<{ draft: WeddingDraft; size: PrintSize; photo: HTMLCanvasElement | undefined; photos:WeddingPhotos; error: string }>();
  const [notice, setNotice] = useState("");
  const photoSlots=useWeddingPhotoSlots(setNotice);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const templateStrip = useRef<HTMLDivElement>(null);
  const currentPhoto = useRef<HTMLCanvasElement>(undefined);
  const uploadSequence = useRef(0);
  const mounted = useRef(true);
  const currentTemplate = templateById(draft.templateId);
  const templates = orderWeddingTemplates(WEDDING_TEMPLATES.filter(t => t.occasion === draft.occasion));
  const dimensions = PRINT_SIZES[size];
  const ready = previewState?.draft === draft && previewState?.size === size && previewState?.photo === photo && previewState?.photos === photoSlots.photos;
  const error = ready ? previewState.error : "";

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (currentPhoto.current) releaseCanvas(currentPhoto.current); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const height = Math.round(720 * dimensions.height / dimensions.width);
    const timer = setTimeout(() => {
      void renderWedding(draft, 720, height, photo,photoSlots.photos).then(result => {
        if (!cancelled && preview.current) {
          const target = preview.current;
          target.width = result.canvas.width; target.height = result.canvas.height;
          const context = target.getContext("2d");
          context?.drawImage(result.canvas, 0, 0);
          setPreviewState({ draft, size, photo,photos:photoSlots.photos, error: !context ? "Preview is unavailable." : result.overflow.length ? "Please shorten: " + result.overflow.join(", ") + ". This text does not fit safely." : "" });
        }
        releaseCanvas(result.canvas);
      }).catch(error => {
        if (!cancelled) setPreviewState({ draft, size, photo,photos:photoSlots.photos, error: error instanceof Error ? error.message : "Preview could not be rendered. Please retry." });
      });
    }, 100);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [draft, size, photo, photoSlots.photos, dimensions.height, dimensions.width]);

  useEffect(() => {
    const strip = templateStrip.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (strip && selected) strip.scrollTo({ left: strip.scrollLeft + selected.getBoundingClientRect().left - strip.getBoundingClientRect().left - 5, behavior: "instant" });
  }, [draft.templateId]);
  function update<K extends keyof WeddingDraft>(key: K, value: WeddingDraft[K]) { setDraft(previous => ({ ...previous, [key]: value })); setNotice(""); }
  function chooseTemplate(id: string) {
    setDraft(previous => selectWeddingTemplate(previous,id));
    setNotice("");
  }
  useImperativeHandle(ref, () => ({ chooseTemplate(id: string) {
    if (busy || photoBusy || photoSlots.busy) return;
    chooseTemplate(id);
    const target = document.getElementById("wedding-editor");
    target?.scrollIntoView({ block: "start", behavior: "instant" });
    target?.focus({ preventScroll: true });
  } }));
  function changeLanguage(language: "en" | "hi") {
    setDraft(previous => ({ ...previous, language })); setNotice("Date language updated. Your wording is preserved; enter Hindi or English in any field.");
  }
  async function addPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    const sequence = ++uploadSequence.current;
    setPhotoBusy(true); setNotice("");
    try {
      const next = await weddingPhoto(file);
      if (!mounted.current || sequence !== uploadSequence.current) { releaseCanvas(next); return; }
      if (currentPhoto.current) releaseCanvas(currentPhoto.current);
      currentPhoto.current = next; setPhoto(next);
      setNotice("Photo added. The circular preview shows the exact centre crop used in your export.");
    } catch(error) { if (mounted.current && sequence === uploadSequence.current) setNotice(error instanceof Error ? error.message : "Photo could not be opened."); }
    finally { if (mounted.current && sequence === uploadSequence.current) setPhotoBusy(false); }
  }
  function removePhoto() { uploadSequence.current++; if (currentPhoto.current) releaseCanvas(currentPhoto.current); currentPhoto.current = undefined; setPhoto(undefined); setNotice("Photo removed."); }
  async function download() {
    if (!ready || error || busy || photoBusy || photoSlots.busy) return;
    setBusy(true); setNotice("Preparing your download locally…");
    try {
      const blob = await exportWedding(draft,size,format,photo,photoSlots.photos);
      const { downloadBlob } = await import("@/core/runtime/runtime");
      if (mounted.current) {
        downloadBlob(blob,"shotexa-" + draft.occasion.toLowerCase().replaceAll(" ","-") + "-" + size + "." + format,true);
        setNotice("Download started. Check your saved file before sharing or printing.");
      }
    } catch(error) { if (mounted.current) setNotice(error instanceof Error ? error.message : "Export failed. Try 5 × 7 inches or another browser."); }
    finally { if (mounted.current) setBusy(false); }
  }
  const field = (key: "intro" | "name1" | "name2" | "heading" | "eventSubtitle" | "tagline" | "time", label: string, maxLength: number) =>
    <label className={styles.field}>{label}<input value={draft[key]} maxLength={maxLength} onChange={e => update(key,e.target.value)} /></label>;

  return <section id="wedding-editor" className={styles.editor} aria-label="Wedding Studio editor" tabIndex={-1}>
    <div className={styles.editorTop}><div><span className={styles.kicker}>YOUR DESIGN STUDIO</span><h2>Make it yours.</h2></div><span className={styles.local}><ShieldCheck size={17} aria-hidden /> Private by design</span></div>
    <fieldset disabled={busy || photoBusy || photoSlots.busy} className={styles.templatePicker}>
      <label className={styles.occasion}>Choose an occasion<select aria-label="Occasion" value={draft.occasion} onChange={e => chooseTemplate(featuredWeddingTemplate(e.target.value as Occasion).id)}>{OCCASIONS.map(value => <option key={value}>{value}</option>)}</select></label>
      <div><p className={styles.stripHint}>Choose a design · swipe for more <a href="#wedding-gallery">View gallery</a></p><div ref={templateStrip} className={styles.templateStrip} role="group" aria-label="Templates">
        {templates.map(t => <button key={t.id} type="button" aria-pressed={draft.templateId === t.id} onClick={() => chooseTemplate(t.id)} className={styles.templateChoice}>
          <Image src={weddingPreviewPath(t.id)} alt={t.description} width={100} height={140} unoptimized />
          <span>{t.name}{(t.premium||t.modern) && <small className={styles.premiumBadge}>{t.modern?"Photo design":"Premium"}</small>}</span>
        </button>)}
      </div></div>
    </fieldset>
    <div className={styles.mobileJumps}><a href="#wedding-details">Edit details</a><a href="#wedding-preview">View preview</a></div>
    <div className={styles.workspace}>
      <div className={styles.settings} id="wedding-details">
        <fieldset disabled={busy || photoBusy || photoSlots.busy}>
          <legend><SlidersHorizontal size={17} aria-hidden /> The lovely details</legend>
          <label className={styles.field}>Date language<select value={draft.language} onChange={e => changeLanguage(e.target.value as "en" | "hi")}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
          <p className={styles.hint}>Type in Hindi, English or both. Fonts are loaded from Shotexa.</p>
          <button type="button" className={styles.textButton} onClick={() => {
            const sample = starterDraft(draft.occasion,draft.language,draft.templateId);
            setDraft(previous => ({ ...previous, intro:sample.intro,heading:sample.heading,eventSubtitle:sample.eventSubtitle,tagline:sample.tagline,name1:sample.name1,name2:sample.name2,date:sample.date,time:sample.time,venue:sample.venue,message:sample.message }));
            setNotice("Sample wording applied.");
          }}>Use {draft.language === "hi" ? "Hindi" : "English"} sample wording</button>
          {field("intro","Intro line",100)}
          {field("heading",currentTemplate.premium?"Event title":"Invitation heading",80)}
          {(["nachde-nights","haldi-party"].includes(draft.templateId) || draft.eventSubtitle) && field("eventSubtitle","Event subtitle",60)}
          <div className={styles.twoColumns}>{field("name1","First name",60)}{field("name2","Second name",60)}</div>
          <div className={styles.twoColumns}><label className={styles.field}>Date<input type="date" value={draft.date} onChange={e => update("date",e.target.value)} /></label>{field("time","Time",50)}</div>
          <label className={styles.field}>Venue<textarea rows={2} value={draft.venue} maxLength={180} onChange={e => update("venue",e.target.value)} /></label>
          <label className={styles.field}>Invitation message<textarea rows={3} value={draft.message} maxLength={240} onChange={e => update("message",e.target.value)} /></label>
          {field("tagline","Extra note / tagline",120)}
          {!currentTemplate.modern && <>
          <label className={styles.field}>Optional photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={addPhoto} /></label>
          <p className={styles.hint}>PNG, JPG or WebP · up to 20 MB / 20 MP. The preview shows the centre crop and exact photo position. Your photo stays in this tab.</p>
          {photo && <button type="button" className={styles.textButton} onClick={removePhoto}><X size={15} aria-hidden /> Remove photo</button>}
          </>}
        </fieldset>
        {currentTemplate.modern && <WeddingPhotoSlotControls slots={modernLayout(currentTemplate.id).photos} controls={photoSlots} disabled={busy||photoBusy} />}
        <fieldset disabled={busy || photoBusy || photoSlots.busy}>
          <legend><Flower2 size={18} aria-hidden /> Colours & type</legend>
          <div className={styles.colors}>{(["paper","ink","accent"] as const).map(key => <label key={key}>{key === "paper" ? "Paper" : key === "ink" ? "Text" : "Ornaments"}<input type="color" aria-label={key === "ink" ? "Text colour" : key === "paper" ? "Paper colour" : "Ornament colour"} value={draft[key]} disabled={!!currentTemplate.artwork && key==="paper"} onChange={e => update(key,e.target.value)} /></label>)}</div>
          {currentTemplate.artwork && <p className={styles.hint}>Illustration colours stay faithful to the reference. Text and rule colours remain editable.</p>}
          <label className={styles.field}>Font style<select value={draft.font} onChange={e => update("font",e.target.value as WeddingDraft["font"])}><option value="serif">Template typography</option><option value="sans">Simple · Hindi / English</option></select></label>
          <label className={styles.field}>Text size · {Math.round(draft.textScale*100)}%<input type="range" min=".8" max="1.2" step=".05" value={draft.textScale} onChange={e => update("textScale",Number(e.target.value))} /></label>
          <button type="button" className={styles.textButton} onClick={() => setDraft(previous => ({ ...previous,paper:currentTemplate.paper,ink:currentTemplate.ink,accent:currentTemplate.accent,font:"serif",textScale:1 }))}>Restore template styling</button>
        </fieldset>
        <a className={styles.returnPreview} href="#wedding-preview">Review & download ↑</a>
      </div>
      <div className={styles.previewColumn} id="wedding-preview">
        <div className={styles.previewHeading}><span>LIVE PREVIEW</span><span>{currentTemplate.name}</span></div>
        <div className={styles.previewStage} aria-busy={!ready}>
          <canvas ref={preview} width={720} height={1008} role="img" aria-label={"Invitation preview: " + draft.heading + ", " + draft.name1 + " and " + draft.name2} data-testid="wedding-preview" data-template-id={draft.templateId} style={{ aspectRatio: dimensions.width + " / " + dimensions.height }} />
        </div>
        <p className={styles.previewCaption}>{!ready ? "Updating preview…" : error ? "Shorten the highlighted fields before downloading." : "Review your wording here, then download your invitation."}</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <fieldset disabled={busy || photoBusy || photoSlots.busy} className={styles.export}>
          <legend>Ready to invite everyone?</legend>
          <div className={styles.twoColumns}><label className={styles.field}>Print size<select value={size} onChange={e => setSize(e.target.value as PrintSize)}>{Object.entries(PRINT_SIZES).map(([id,s]) => <option key={id} value={id}>{s.label}</option>)}</select></label>
          <label className={styles.field}>File format<select value={format} onChange={e => setFormat(e.target.value as typeof format)}><option value="png">PNG · crisp image</option><option value="jpg">JPG · easy to share</option><option value="pdf">PDF · actual print size</option></select></label></div>
          <p className={styles.hint} data-testid="wedding-dimensions">{dimensions.width} × {dimensions.height} pixels · {dimensions.mm[0]} × {dimensions.mm[1]} mm. PDF prints at this size; print at 100%. No bleed or crop marks.</p>
          {currentTemplate.artwork && <p className={styles.hint} data-testid="wedding-artwork-resolution">Illustration: {currentTemplate.artwork.width} × {currentTemplate.artwork.height} px · approximately {Math.round(currentTemplate.artwork.width/(dimensions.mm[0]/25.4))} ppi at this print size. Text renders at the full export resolution. Check a proof before enlarging.</p>}
          <button type="button" className={styles.download} onClick={download} disabled={!ready || !!error || busy || photoBusy || photoSlots.busy}><Download size={19} aria-hidden />{busy ? "Preparing download…" : "Download " + format.toUpperCase()}</button>
          <p className={styles.hint}>Free · no signup · no watermark. Keep a copy before leaving; drafts are not saved.</p>
        </fieldset>
        <p className={styles.status} role="status" aria-live="polite">{photoBusy||photoSlots.busy ? "Opening photos locally…" : notice}</p>
      </div>
    </div>
  </section>;
}


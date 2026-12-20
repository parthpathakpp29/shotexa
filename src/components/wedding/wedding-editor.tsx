"use client";

import Image from "next/image";
import { useEffect, useImperativeHandle, useRef, useState, type ChangeEvent, type Ref, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Download, Flower2, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { OCCASIONS, selectWeddingTemplate, PRINT_SIZES, WEDDING_TEMPLATES, starterDraft, templateById, type Occasion, type WeddingDraft } from "@/core/wedding/catalog";
import { DESIGN_SIZES, exportWedding, releaseCanvas, renderWedding, weddingPhoto, type DesignSize } from "@/core/wedding/render";
import { selectStudioTemplate, studioDraft, studioThumbnail, studioWording, type SeasonalField, type StudioTemplate } from "@/core/design-studio/templates";
import { modernLayout } from "@/core/wedding/modern";
import { featuredWeddingTemplate, isWeddingPhotoDesign, orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import { itinerarySamples } from "@/core/wedding/itinerary";
import type { LayerField } from "@/core/wedding/premium";
import { WeddingItineraryFields } from "./wedding-itinerary-fields";
import type { WeddingPhotos } from "@/core/wedding/photos";
import { useWeddingPhotoSlots,WeddingPhotoSlotControls } from "./wedding-photo-controls";
import styles from "./wedding.module.css";

export interface WeddingEditorHandle { chooseTemplate(id: string): boolean }
interface StudioCollection {
  name: string;
  templates: StudioTemplate[];
  initialId: string;
}
export function WeddingEditor({ initialOccasion = "Wedding", initialTemplateId, focusOnOpen = false, collection, ref, onTemplateChange }: { initialOccasion?: Occasion; initialTemplateId?: string; focusOnOpen?: boolean; collection?: StudioCollection; ref?: Ref<WeddingEditorHandle>; onTemplateChange?: (id: string) => void }) {
  const [draft, setDraft] = useState(() => collection
    ? studioDraft(collection.templates.find(template => template.id === collection.initialId) ?? collection.templates[0])
    : starterDraft(initialTemplateId ? templateById(initialTemplateId).occasion : initialOccasion, "en", initialTemplateId ?? featuredWeddingTemplate(initialOccasion).id));
  const [size, setSize] = useState<DesignSize>(!collection && draft.occasion === "Welcome Board" ? "a3" : "invitation");
  const [format, setFormat] = useState<"png" | "jpg" | "pdf">("png");
  const [photo, setPhoto] = useState<HTMLCanvasElement>();
  const [previewState, setPreviewState] = useState<{ draft: WeddingDraft; size: DesignSize; photo: HTMLCanvasElement | undefined; photos:WeddingPhotos; error: string; issues: string[] }>();
  const [notice, setNotice] = useState("");
  const [photoFeedback, setPhotoFeedback] = useState("");
  const [renderAttempt, setRenderAttempt] = useState(0);
  const [stripEdges, setStripEdges] = useState({ previous: false, next: true });
  const photoSlots=useWeddingPhotoSlots(setNotice);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const preview = useRef<HTMLCanvasElement>(null);
  const templateStrip = useRef<HTMLDivElement>(null);
  const currentPhoto = useRef<HTMLCanvasElement>(undefined);
  const uploadSequence = useRef(0);
  const mounted = useRef(true);
  const currentTemplate = templateById(draft.templateId);
  const studio = collection?.templates.find(template => template.id === draft.templateId);
  const edition = studio ? undefined : currentTemplate.edition;
  const appearance = studio ?? currentTemplate;
  const slots = studio ? studio.photos ?? [] : edition ? [edition.photo] : currentTemplate.modern ? modernLayout(currentTemplate.id).photos : [];
  const starter = featuredWeddingTemplate(draft.occasion);
  const templates = collection?.templates ?? [starter, ...orderWeddingTemplates(WEDDING_TEMPLATES.filter(t => t.occasion === draft.occasion && t.id !== starter.id))];
  const sizes = collection || edition ? DESIGN_SIZES : PRINT_SIZES;
  const hasLayer = (field: LayerField) => !edition || edition.layers.some(layer => layer.field === field) ||
    edition.noPhotoLayers?.some(layer => layer.field === field);
  const dimensions = DESIGN_SIZES[size];
  const ready = previewState?.draft === draft && previewState?.size === size && previewState?.photo === photo && previewState?.photos === photoSlots.photos;
  const error = ready ? previewState.error : "";
  const issues = ready ? previewState.issues : [];
  const overflowPatterns: Partial<Record<keyof WeddingDraft, RegExp>> = { intro: /intro/i, heading: /heading|title/i, eventSubtitle: /subtitle|heading|title/i, name1: /first name|names|couple/i, name2: /second name|names|couple/i, date: /date/i, time: /time/i, venue: /venue/i, message: /message/i, tagline: /tagline|note/i };
  const invalid = (key: keyof WeddingDraft) => issues.some(issue => !/^Event \d+ /.test(issue) && (studio
    ? studio.layers.some(layer => layer.field === key && layer.label === issue)
    : overflowPatterns[key]?.test(issue)));

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; if (currentPhoto.current) releaseCanvas(currentPhoto.current); };
  }, []);

  const isStudio = !!collection;
  useEffect(() => {
    if (!isStudio && !focusOnOpen) return;
    const section = document.getElementById("wedding-editor");
    section?.scrollIntoView({ block: "start", behavior: "instant" });
    section?.focus({ preventScroll: true });
  }, [isStudio, focusOnOpen]);

  useEffect(() => {
    let cancelled = false;
    const height = Math.round(720 * dimensions.height / dimensions.width);
    const timer = setTimeout(() => {
      void renderWedding(draft, 720, height, photo,photoSlots.photos,studio).then(result => {
        if (!cancelled && preview.current) {
          const target = preview.current;
          target.width = result.canvas.width; target.height = result.canvas.height;
          const context = target.getContext("2d");
          context?.drawImage(result.canvas, 0, 0);
          setPreviewState({ draft, size, photo,photos:photoSlots.photos, issues: result.overflow, error: !context ? "Preview is unavailable." : result.overflow.length ? "Please shorten: " + result.overflow.join(", ") + ". This text does not fit safely." : "" });
        }
        releaseCanvas(result.canvas);
      }).catch(error => {
        if (!cancelled) setPreviewState({ draft, size, photo,photos:photoSlots.photos, issues: [], error: error instanceof Error ? error.message : "Preview could not be rendered. Please retry." });
      });
    }, 100);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [draft, size, photo, photoSlots.photos, dimensions.height, dimensions.width, renderAttempt, studio]);

  useEffect(() => {
    const strip = templateStrip.current;
    const selected = strip?.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    if (strip && selected) strip.scrollTo({ left: strip.scrollLeft + selected.getBoundingClientRect().left - strip.getBoundingClientRect().left - 5, behavior: "instant" });
  }, [draft.templateId]);
  useEffect(() => {
    const strip = templateStrip.current;
    if (!strip) return;
    const measure = () => setStripEdges({ previous: strip.scrollLeft > 3, next: strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 3 });
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    strip.addEventListener("scroll", measure, { passive: true });
    return () => { observer.disconnect(); strip.removeEventListener("scroll", measure); };
  }, [draft.occasion]);
  function scrollTemplates(direction: number) {
    const strip = templateStrip.current;
    strip?.scrollBy({ left: direction * strip.clientWidth * .8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  function templateKeys(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button"));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, index + (event.key === "ArrowRight" ? 1 : -1)));
    buttons[next]?.focus();
  }
  function update<K extends keyof WeddingDraft>(key: K, value: WeddingDraft[K]) { setDraft(previous => ({ ...previous, [key]: value })); setNotice(""); }
  function chooseTemplate(id: string) {
    setDraft(previous => {
      if (!collection) return selectWeddingTemplate(previous,id);
      const current = collection.templates.find(template => template.id === previous.templateId);
      const next = collection.templates.find(template => template.id === id);
      return current && next ? selectStudioTemplate(previous, current, next) : previous;
    });
    if (!collection) {
      const next = templateById(id);
      if (next.edition && next.occasion === "Welcome Board" && draft.occasion !== "Welcome Board") setSize("a3");
      else if (!next.edition) setSize(previous => previous in PRINT_SIZES ? previous : "invitation");
    }
    onTemplateChange?.(id);
    setNotice("");
  }
  useImperativeHandle(ref, () => ({ chooseTemplate(id: string) {
    if (busy || photoBusy || photoSlots.busy) return false;
    chooseTemplate(id);
    const target = document.getElementById("wedding-editor");
    target?.scrollIntoView({ block: "start", behavior: "instant" });
    target?.focus({ preventScroll: true });
    return true;
  } }));
  function changeLanguage(language: "en" | "hi") {
    setDraft(previous => ({ ...previous, language })); setNotice(collection ? "Sample language updated. Use the sample wording button to apply it." : "Date language updated. Your wording is preserved; enter Hindi or English in any field.");
  }
  async function addPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    const sequence = ++uploadSequence.current;
    setPhotoBusy(true); setNotice(""); setPhotoFeedback("");
    try {
      const next = await weddingPhoto(file);
      if (!mounted.current || sequence !== uploadSequence.current) { releaseCanvas(next); return; }
      if (currentPhoto.current) releaseCanvas(currentPhoto.current);
      currentPhoto.current = next; setPhoto(next);
      setNotice("Photo added. The circular preview shows the exact centre crop used in your export.");
    } catch(error) { if (mounted.current && sequence === uploadSequence.current) { const message = error instanceof Error ? error.message : "Photo could not be opened."; setNotice(message); setPhotoFeedback(message); } }
    finally { if (mounted.current && sequence === uploadSequence.current) setPhotoBusy(false); }
  }
  function removePhoto() { setPhotoFeedback(""); uploadSequence.current++; if (currentPhoto.current) releaseCanvas(currentPhoto.current); currentPhoto.current = undefined; setPhoto(undefined); setNotice("Photo removed."); }
  async function download() {
    if (!ready || error || busy || photoBusy || photoSlots.busy) return;
    setBusy(true); setNotice("Preparing your download locally…");
    try {
      const blob = await exportWedding(draft,size,format,photo,photoSlots.photos,studio);
      const { downloadBlob } = await import("@/core/runtime/runtime");
      if (mounted.current) {
        downloadBlob(blob,"shotexa-" + (studio?.id ?? (edition ? draft.templateId : draft.occasion.toLowerCase().replaceAll(" ","-"))) + "-" + size + "." + format,true);
        setNotice(format.toUpperCase() + " download started. Open the saved file to check your wording and photos.");
      }
    } catch(error) { if (mounted.current) setNotice(error instanceof Error ? error.message : "Export failed. Try 5 × 7 inches or another browser."); }
    finally { if (mounted.current) setBusy(false); }
  }
  const field = (key: Exclude<SeasonalField,"date" | "message" | "venue"> | "name2" | "eventSubtitle", label: string, maxLength: number) =>
    <label key={key} className={styles.field}>{label}<input inputMode={key === "year" ? "numeric" : undefined} id={"wedding-field-" + key} aria-label={label} aria-invalid={invalid(key) || undefined} aria-describedby={invalid(key) ? "wedding-fit-" + key : undefined} value={draft[key] ?? ""} maxLength={maxLength} onChange={e => update(key,e.target.value)} />{invalid(key) && <small id={"wedding-fit-" + key} className={styles.fieldError}>Shorten this text or reduce Text size to fit this design.</small>}</label>;

  function sampleWording() {
    if (studio) {
      setDraft(previous => ({ ...previous, ...studioWording(studio, previous.language) }));
    } else {
      const sample = starterDraft(draft.occasion,draft.language,draft.templateId);
      setDraft(previous => ({ ...previous, intro:sample.intro,heading:sample.heading,eventSubtitle:sample.eventSubtitle,tagline:sample.tagline,name1:sample.name1,name2:sample.name2,date:sample.date,time:sample.time,venue:sample.venue,message:sample.message, ...(sample.itinerary && { itinerary: sample.itinerary }) }));
    }
    setNotice("Sample wording applied.");
  }

  const dateField = <label key="date" className={styles.field}>Date<input type="date" aria-invalid={invalid("date") || undefined} value={draft.date} onChange={e => update("date",e.target.value)} /></label>;
  function longField(key: "venue" | "message", label: string, limit: number) {
    return <label key={key} className={styles.field}><span className={styles.fieldLabel}>{label} <span aria-hidden>{draft[key].length}/{limit}</span></span>
      <textarea id={"wedding-field-" + key} aria-label={label} aria-invalid={invalid(key) || undefined} aria-describedby={invalid(key) ? "wedding-fit-" + key : undefined} rows={key === "venue" ? 2 : 3} value={draft[key]} maxLength={limit} onChange={e => update(key,e.target.value)} />
      {invalid(key) && <small id={"wedding-fit-" + key} className={styles.fieldError}>{key === "venue" ? "Use a shorter address or reduce Text size." : "Shorten your message or reduce Text size."}</small>}
    </label>;
  }
  return <section id="wedding-editor" className={styles.editor} aria-label={collection ? collection.name + " editor" : "Wedding Studio editor"} tabIndex={-1}>
    <div className={styles.editorTop}><div><span className={styles.kicker}>YOUR DESIGN STUDIO</span><h2>Make it yours.</h2><p className={styles.editorLead}>Choose your design, replace the examples, then download.</p></div><span className={styles.local}><ShieldCheck size={17} aria-hidden /> Private by design</span></div>
    <fieldset disabled={busy || photoBusy || photoSlots.busy} aria-label="Choose a design" className={styles.templatePicker} data-seasonal={isStudio}>
      {!collection && <label className={styles.occasion}>Choose an occasion<select aria-label="Occasion" value={draft.occasion} onChange={e => chooseTemplate(featuredWeddingTemplate(e.target.value as Occasion).id)}>{OCCASIONS.map(value => <option key={value}>{value}</option>)}</select></label>}
      <div className={styles.stripContainer}><div className={styles.stripToolbar}><p className={styles.stripHint}>{templates.length} designs · choose one to begin <a href={collection ? "#designs" : "#wedding-gallery"}>View gallery</a></p><div className={styles.stripNavigation}><button type="button" aria-label="Previous designs" aria-controls="wedding-template-strip" disabled={!stripEdges.previous} onClick={() => scrollTemplates(-1)}><ArrowLeft size={18} aria-hidden /></button><button type="button" aria-label="Next designs" aria-controls="wedding-template-strip" disabled={!stripEdges.next} onClick={() => scrollTemplates(1)}><ArrowRight size={18} aria-hidden /></button></div></div><div id="wedding-template-strip" ref={templateStrip} className={styles.templateStrip} role="group" aria-label="Templates" onKeyDown={templateKeys}>
        {templates.map(t => <button key={t.id} type="button" aria-label={t.name} aria-pressed={draft.templateId === t.id} onClick={() => chooseTemplate(t.id)} className={styles.templateChoice}>
          <Image src={collection ? studioThumbnail(t.id) : weddingPreviewPath(t.id)} alt="" width={100} height={140} sizes="106px" />{draft.templateId === t.id && <span className={styles.selectedIndicator} aria-hidden><Check size={15} /></span>}
          <span>{t.name}{"premium" in t && (t.premium || t.modern) && <small className={styles.premiumBadge}>{isWeddingPhotoDesign(t) ? "Photo design" : "Premium"}</small>}</span>
        </button>)}
      </div></div>
    </fieldset>
    <div className={styles.mobileJumps}><a href="#wedding-details">Edit details</a><a href="#wedding-preview">View preview</a></div>
    <div className={styles.workspace}>
      <div className={styles.settings} id="wedding-details" tabIndex={-1}>
        <fieldset disabled={busy || photoBusy || photoSlots.busy}>
          <legend><SlidersHorizontal size={17} aria-hidden /> {collection ? "Your wording" : "Your event details"}</legend>
          {!collection && <div className={styles.exampleNotice}><strong>Start with the examples. Finish with your story.</strong><p>Names and event details are sample wording. Replace them with your own before downloading.</p></div>}
          <label className={styles.field}>{collection ? "Sample language" : "Date language"}<select value={draft.language} onChange={e => changeLanguage(e.target.value as "en" | "hi")}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
          <p className={styles.hint}>{collection ? "Type in Hindi, English or both. You can also start with a sample below." : "This changes date formatting. Every field accepts Hindi, English or both."}</p>
          <button type="button" className={styles.textButton} onClick={sampleWording}>Use {draft.language === "hi" ? "Hindi" : "English"} sample wording</button>
          <p className={styles.hint}>{collection ? "Applying a sample replaces your wording. Your images and styling stay." : "Sample wording replaces names and event details. Your photos and styling stay."}</p>
          {studio ? studio.layers.map(layer => {
            const key = layer.field as SeasonalField;
            if (key === "date") return dateField;
            if (key === "venue" || key === "message") return longField(key, layer.label, key === "venue" ? 180 : 240);
            if (key === "heading") return <label key={key} className={styles.field}>{layer.label}<textarea value={draft.heading} aria-invalid={invalid(key) || undefined} rows={2} maxLength={80} onChange={event => update("heading", event.target.value)} /></label>;
            return field(key, layer.label, key === "year" ? 4 : 100);
          }) : <>
          {hasLayer("intro") && field("intro", edition ? "Intro / family names" : "Intro line",100)}
          {field("heading",currentTemplate.premium?"Event title":"Invitation heading",80)}
          {(edition || ["nachde-nights","haldi-party"].includes(draft.templateId) || draft.eventSubtitle) && field("eventSubtitle","Event subtitle",60)}
          <div className={styles.twoColumns}>{field("name1","First name",60)}{field("name2","Second name",60)}</div>
          {edition?.itinerary ? <WeddingItineraryFields events={draft.itinerary ?? itinerarySamples(draft.language)} issues={issues}
            onChange={apply => setDraft(previous => ({ ...previous, itinerary: apply(previous.itinerary ?? itinerarySamples(previous.language)) }))} /> : <>
            <div className={styles.twoColumns}>{dateField}{hasLayer("time") && field("time","Time",50)}</div>
            {longField("venue", "Venue", 180)}
          </>}
          {longField("message", edition?.itinerary ? "Itinerary note" : "Invitation message", 240)}
          {field("tagline","Extra note / tagline",120)}
          {!currentTemplate.modern && !edition && <>
          <label className={styles.field}>Optional photo<input type="file" accept="image/png,image/jpeg,image/webp" aria-invalid={!!photoFeedback || undefined} aria-describedby={photoFeedback ? "wedding-photo-feedback" : undefined} onChange={addPhoto} /></label>
          <p className={styles.hint}>PNG, JPG or WebP · up to 20 MB / 20 MP. The preview shows the centre crop and exact photo position. Your photo stays in this tab.</p>
          {photoFeedback && <p id="wedding-photo-feedback" className={styles.fieldError}>{photoFeedback}</p>}
          {photo && <button type="button" className={styles.textButton} onClick={removePhoto}><X size={15} aria-hidden /> Remove photo</button>}
          </>}
          </>}
        </fieldset>
        {slots.length > 0 && <WeddingPhotoSlotControls slots={slots} controls={photoSlots} disabled={busy||photoBusy} hideEmptyFrames={!!edition} />}
        <fieldset disabled={busy || photoBusy || photoSlots.busy}>
          <legend><Flower2 size={18} aria-hidden /> Colours & type</legend>
          <div className={styles.colors}>{(["paper","ink","accent"] as const).map(key => <label key={key}>{key === "paper" ? "Paper" : key === "ink" ? "Text" : "Ornaments"}<input type="color" aria-label={key === "ink" ? "Text colour" : key === "paper" ? "Paper colour" : "Ornament colour"} value={draft[key]} disabled={!collection && !edition && !!currentTemplate.artwork && key==="paper"} onChange={e => update(key,e.target.value)} /></label>)}</div>
          {studio?.illustration?.placement === "full-bleed" && <p className={styles.hint}>Paper colour fills any margins around the artwork.</p>}
          {edition && currentTemplate.artwork && <p className={styles.hint}>The painted artwork keeps its palette. Paper colour fills the margins on other sizes.</p>}
          {!collection && !edition && currentTemplate.artwork && <p className={styles.hint}>Illustration colours stay faithful to the reference. Text and rule colours remain editable.</p>}
          <label className={styles.field}>Font style<select value={draft.font} onChange={e => update("font",e.target.value as WeddingDraft["font"])}><option value="serif">Template typography</option><option value="sans">Simple · Hindi / English</option></select></label>
          <label className={styles.field}>Text size · {Math.round(draft.textScale*100)}%<input type="range" min=".8" max="1.2" step=".05" value={draft.textScale} onChange={e => update("textScale",Number(e.target.value))} /></label>
          <button type="button" className={styles.textButton} onClick={() => setDraft(previous => ({ ...previous,paper:appearance.paper,ink:appearance.ink,accent:appearance.accent,font:"serif",textScale:1 }))}>Restore template styling</button>
        </fieldset>
        <a className={styles.returnPreview} href="#wedding-preview">Review & download ↑</a>
      </div>
      <div className={styles.previewColumn} id="wedding-preview" tabIndex={-1}>
        <div className={styles.previewHeading}><span>LIVE PREVIEW</span><span>{appearance.name}</span></div>
        <div className={styles.previewStage} aria-busy={!ready}>
          <canvas ref={preview} width={720} height={1008} role="img" aria-label={collection ? "Design preview: " + draft.heading + (draft.year ? ", " + draft.year : "") : (edition?.itinerary ? "Itinerary preview: " : "Invitation preview: ") + draft.heading + ", " + draft.name1 + " and " + draft.name2} data-testid="wedding-preview" data-template-id={draft.templateId} style={{ aspectRatio: dimensions.width + " / " + dimensions.height }} />
        </div>
        <p className={styles.previewCaption}>{!ready ? "Updating preview…" : issues.length ? "Check the highlighted fields before downloading." : error ? "The preview needs attention before you can download." : "Your changes appear here automatically."}</p>
        {error && <div className={styles.error} role="alert"><p>{error}</p>{issues.length ? <button type="button" onClick={() => document.querySelector<HTMLElement>('#wedding-details [aria-invalid="true"]')?.focus()}>Go to the fields that need attention</button> : <button type="button" onClick={() => { setPreviewState(undefined); setRenderAttempt(value => value + 1); }}>Retry preview</button>}</div>}
        <fieldset disabled={busy || photoBusy || photoSlots.busy} className={styles.export}>
          <legend>Download your design</legend>
          <div className={styles.twoColumns}><label className={styles.field}>{collection || edition ? "Design size" : "Print size"}<select value={size} onChange={e => setSize(e.target.value as DesignSize)}>{Object.entries(sizes).map(([id, spec]) => <option key={id} value={id}>{id === "invitation" ? "5 × 7 inch card" : id === "a4" ? "A4 sheet" : id === "a3" ? (collection ? "A3 poster" : "A3 welcome board") : spec.label}</option>)}</select></label>
          <label className={styles.field}>File format<select value={format} onChange={e => setFormat(e.target.value as typeof format)}><option value="png">PNG · crisp image</option><option value="jpg">JPG · easy to share</option><option value="pdf">PDF · actual print size</option></select></label></div>
          <button type="button" className={styles.download} onClick={download} disabled={!ready || !!error || busy || photoBusy || photoSlots.busy}><Download size={19} aria-hidden />{busy ? "Preparing download…" : "Download " + format.toUpperCase()}</button>
          <details className={styles.printNotes}><summary>Print sizes & quality</summary>
          <p className={styles.hint} data-testid="wedding-dimensions">{dimensions.width} × {dimensions.height} pixels · {dimensions.mm[0]} × {dimensions.mm[1]} mm. For PDF, print at 100% / actual size.</p>
          {studio?.illustration?.placement === "full-bleed" && <p className={styles.hint}>Artwork source {studio.illustration.width} × {studio.illustration.height} px. Text renders at the selected export size.</p>}
          {!collection && currentTemplate.artwork && <p className={styles.hint} data-testid="wedding-artwork-resolution">Illustration: {currentTemplate.artwork.width} × {currentTemplate.artwork.height} px · approximately {Math.round(currentTemplate.artwork.width/(dimensions.mm[0]/25.4))} ppi at this print size. Text stays sharp; the illustration has this source resolution. Check a proof before enlarging.</p>}
{(collection || edition) && <p className={styles.hint}>Social formats keep the proportions of the design and extend the paper colour to fill the output.</p>}
<p className={styles.hint}>PDF is flattened RGB artwork, with no bleed, crop marks or editable text. A3 is the largest supported size. Ask your printer for a proof before enlarging.</p></details>
          <p className={styles.hint}>No watermark. Download before leaving or reloading; drafts are not saved.</p>
        </fieldset>
        <p className={styles.status} role="status" aria-live="polite">{photoBusy||photoSlots.busy ? "Opening photos locally…" : notice}</p>
      </div>
    </div>
  </section>;
}


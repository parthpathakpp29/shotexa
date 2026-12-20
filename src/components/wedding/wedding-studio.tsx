"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, X } from "lucide-react";
import { useRef, useState, type MouseEvent } from "react";
import type { WeddingPageConfig } from "@/config/wedding";
import { OCCASIONS, WEDDING_TEMPLATES, templateById, type Occasion } from "@/core/wedding/catalog";
import { featuredWeddingTemplate, isWeddingPhotoDesign, orderWeddingTemplates, weddingPreviewLink, weddingPreviewPath } from "@/core/wedding/discovery";
import type { WeddingEditorHandle } from "./wedding-editor";
import styles from "./wedding.module.css";

const WeddingEditor = dynamic(() => import("./wedding-editor").then(module => module.WeddingEditor), {
  loading: () => <p id="wedding-editor" className={styles.hint} role="status">Opening editor…</p>,
});

/** Gallery browsing and previews share one editor; they never create or reset a draft. */
export function WeddingStudio({ config }: { config: WeddingPageConfig }) {
  const editor = useRef<WeddingEditorHandle>(null);
  const opener = useRef<HTMLElement | null>(null);
  const focusEditorOnClose = useRef(false);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [filter, setFilter] = useState<Occasion | "all">(config.occasion === "Wedding" ? "all" : config.occasion);
  const [selected, setSelected] = useState(featuredWeddingTemplate(config.occasion).id);
  const [initialTemplateId, setInitialTemplateId] = useState<string>();
  const editorOpen = !config.deferEditor || initialTemplateId !== undefined;
  const [previewId, setPreviewId] = useState<string | null>(null);
  const templates = orderWeddingTemplates(WEDDING_TEMPLATES.filter(t => filter === "all" || t.occasion === filter));
  const preview = previewId ? templateById(previewId) : null;
  function openPreview(event: MouseEvent<HTMLAnchorElement>, id: string) {
    event.preventDefault();
    opener.current = event.currentTarget;
    focusEditorOnClose.current = false;
    setPreviewId(id);
  }
  function openDesign(id: string) {
    if (editor.current) return editor.current.chooseTemplate(id);
    setInitialTemplateId(id);
    setSelected(id);
    return true;
  }
  function usePreview() {
    if (preview && openDesign(preview.id)) {
      focusEditorOnClose.current = true;
      setPreviewId(null);
    }
  }
  return <>
    {editorOpen ? <WeddingEditor ref={editor} initialOccasion={config.occasion} initialTemplateId={initialTemplateId}
      focusOnOpen={!!config.deferEditor} onTemplateChange={setSelected} /> :
      <section id="wedding-editor" className={styles.editor} aria-label="Wedding Studio editor">
        <div className={styles.editorTop}><div><h2>Make it yours.</h2><p className={styles.editorLead}>Add your wording and photos, then download.</p></div>
          <button type="button" className={styles.primaryAction} onClick={() => openDesign(selected)}>Open editor</button></div>
      </section>}
    <section id="wedding-gallery" className={styles.section} aria-labelledby="template-gallery">
      <span className={styles.kicker}>{config.eyebrow}</span><h2 id="template-gallery">{config.galleryTitle}</h2>
      <p>Switch designs while keeping your wording and local photos.</p>
      <div className={styles.galleryToolbar}>
        <label className={styles.field}>Filter designs by occasion<select value={filter} onChange={e => setFilter(e.target.value as Occasion | "all")}><option value="all">All occasions · {WEDDING_TEMPLATES.length} designs</option>{OCCASIONS.map(occasion => <option key={occasion} value={occasion}>{occasion} · {WEDDING_TEMPLATES.filter(t => t.occasion === occasion).length}</option>)}</select></label>
        <div><p className={styles.galleryCount} role="status">Showing {templates.length} of {WEDDING_TEMPLATES.length} designs</p>{editorOpen && <p className={styles.hint}>In your editor: <strong>{templateById(selected).name}</strong></p>}</div>
      </div>
      <p className={styles.galleryNote}>Preview photos are optional examples.</p>
      <div className={styles.gallery}>{templates.map(t => <figure key={t.id} id={t.id} data-template-id={t.id} data-selected={editorOpen && selected === t.id}>
        <button type="button" className={styles.galleryChoose} aria-label={"Use " + t.name + " template"} aria-pressed={editorOpen && selected === t.id} onClick={() => openDesign(t.id)}>
          <Image src={weddingPreviewPath(t.id)} alt={t.name + ": " + t.description} width={800} height={1120} sizes="(max-width: 379px) calc(100vw - 60px), (max-width: 700px) calc(50vw - 38px), (max-width: 999px) calc(50vw - 52px), 340px" />
          <span className={styles.galleryAction}>{editorOpen && selected === t.id ? "In your editor" : "Use this design"}{editorOpen && selected === t.id ? <Check size={18} aria-hidden /> : <span aria-hidden>↗</span>}</span>
        </button>
        <figcaption><strong>{t.name}</strong><span>{t.occasion}{isWeddingPhotoDesign(t) ? " · Photo layout" : t.premium ? " · Illustrated" : " · Classic"}</span></figcaption>
        <p>{t.description}</p>
        <a className={styles.fullPreview} href={weddingPreviewLink(t.id)} aria-haspopup="dialog" onClick={event => openPreview(event, t.id)} aria-label={"Preview " + t.name}>Preview design <span aria-hidden>↗</span></a>
      </figure>)}</div>
    </section>
    <Dialog.Root open={!!preview} onOpenChange={open => { if (!open) setPreviewId(null); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.dialogOverlay} />
        <Dialog.Content className={styles.previewDialog} onOpenAutoFocus={event => { event.preventDefault(); closeButton.current?.focus(); }} onCloseAutoFocus={event => {
          event.preventDefault();
          if (focusEditorOnClose.current) document.getElementById("wedding-editor")?.focus({ preventScroll: true });
          else opener.current?.focus({ preventScroll: true });
          focusEditorOnClose.current = false;
        }}>
          <div className={styles.dialogHeader}><div><span className={styles.kicker}>DESIGN PREVIEW</span><Dialog.Title className={styles.dialogTitle}>{preview?.name}</Dialog.Title></div><Dialog.Close asChild><button ref={closeButton} type="button" className={styles.closePreview} aria-label="Close preview"><X size={22} aria-hidden /></button></Dialog.Close></div>
          {preview && <div className={styles.dialogBody} role="region" aria-label="Invitation artwork and details" tabIndex={0}><div className={styles.dialogArt}><Image src={weddingPreviewPath(preview.id)} alt={preview.name + ". " + preview.description} width={800} height={1120} sizes="(max-width: 700px) min(80vw, 38.57dvh), min(420px, calc((100dvh - 235px) * 5 / 7))" loading="eager" /></div><div className={styles.dialogInfo}><span className={styles.designOccasion}>{preview.occasion}</span><Dialog.Description>{preview.description}</Dialog.Description><p>Personalise the wording in Hindi or English, add your own photos where supported, and download without a watermark.</p><p className={styles.hint}>These are example details and optional demo photos. Choosing a design keeps the details you have already entered.</p></div></div>}
          <div className={styles.dialogFooter}><Dialog.Close asChild><button type="button" className={styles.secondaryAction}>Keep browsing</button></Dialog.Close><button type="button" className={styles.primaryAction} onClick={usePreview}>Use This Design <span aria-hidden>↗</span></button></div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </>;
}

"use client";

import Image from "next/image";
import { useRef } from "react";
import type { WeddingPageConfig } from "@/config/wedding";
import { WEDDING_TEMPLATES } from "@/core/wedding/catalog";
import { orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import { WeddingEditor, type WeddingEditorHandle } from "./wedding-editor";
import styles from "./wedding.module.css";

/** Gallery selections use the existing editor and preserve its in-memory details/photos. */
export function WeddingStudio({ config }: { config: WeddingPageConfig }) {
  const editor = useRef<WeddingEditorHandle>(null);
  const templates = orderWeddingTemplates(config.occasion === "Wedding" ? WEDDING_TEMPLATES : WEDDING_TEMPLATES.filter(t => t.occasion === config.occasion));
  return <>
    <WeddingEditor ref={editor} initialOccasion={config.occasion} />
    <section id="wedding-gallery" className={styles.section} aria-labelledby="template-gallery">
      <span className={styles.kicker}>{config.eyebrow}</span><h2 id="template-gallery">{config.galleryTitle}</h2>
      <p>Choose a design to make it yours. Your wording and local photos stay in the editor when you switch. {config.occasion === "Wedding" ? "All 28 designs are available below." : "Browse all 28 designs on the Wedding Invitation Maker page."}</p>
      <p className={styles.galleryNote}>Photo examples use optional generated demo images. Your editor starts with empty photo frames.</p>
      <div className={styles.gallery}>{templates.map(t => <figure key={t.id} data-template-id={t.id}>
        <button type="button" className={styles.galleryChoose} aria-label={"Use " + t.name + " template"} onClick={() => editor.current?.chooseTemplate(t.id)}>
          <Image src={weddingPreviewPath(t.id)} alt={t.name + ": " + t.description} width={800} height={1120} sizes="(max-width: 650px) 92vw, (max-width: 850px) 44vw, 350px" unoptimized />
          <span className={styles.galleryAction}>Use this design <span aria-hidden>↗</span></span>
        </button>
        <figcaption><strong>{t.name}</strong><span>{t.occasion}{t.modern ? " · Photo layout" : t.premium ? " · Illustrated" : " · Classic"}</span></figcaption>
        <p>{t.description}</p>
        <a className={styles.fullPreview} href={"/wedding/templates/" + t.id + ".svg"} target="_blank" rel="noopener" aria-label={"Open full preview of " + t.name}>View artwork & text layout <span aria-hidden>↗</span></a>
      </figure>)}</div>
    </section>
  </>;
}

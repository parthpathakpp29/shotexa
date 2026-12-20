"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowUpRight, Check } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { studioThumbnail, type StudioTemplate } from "@/core/design-studio/templates";
import type { WeddingEditorHandle } from "@/components/wedding/wedding-editor";
import styles from "./studio.module.css";

const SharedEditor = dynamic(() => import("@/components/wedding/wedding-editor").then(module => module.WeddingEditor), {
  ssr: false,
  loading: () => <p className={styles.editorLoading} role="status">Opening editor…</p>,
});

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function StudioGallery({ name, templates }: { name: string; templates: StudioTemplate[] }) {
  const [initialId, setInitialId] = useState<string>();
  const [active, setActive] = useState<string>();
  const editor = useRef<WeddingEditorHandle>(null);
  const hydrated = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  function choose(id: string) {
    if (editor.current) {
      editor.current.chooseTemplate(id);
    } else {
      setInitialId(id);
      setActive(id);
    }
  }
  return <>
    <div className={styles.gallery}>
      {templates.map(template =>
        <article key={template.id} className={styles.card}>
          <button type="button" className={styles.cardButton} disabled={!hydrated} aria-pressed={active === template.id} onClick={() => choose(template.id)} aria-label={"Edit " + template.name}>
            <span className={styles.cardArt}>
              <Image src={studioThumbnail(template.id)} alt={template.description} width={480} height={672} unoptimized />
            </span>
            <span className={styles.cardInfo}>
              <span><strong className={styles.cardName}>{template.name}</strong><small className={styles.cardKind}>{active === template.id ? "In your editor" : template.kind}</small></span>
              <span className={styles.cardArrow}>{active === template.id ? <Check aria-hidden size={19} /> : <ArrowUpRight aria-hidden size={19} />}</span>
            </span>
          </button>
        </article>,
      )}
    </div>
    {initialId && <div className={styles.editorBlock}><SharedEditor ref={editor} collection={{ name, templates, initialId }} onTemplateChange={setActive} /></div>}
  </>;
}

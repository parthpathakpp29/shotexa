import { WEDDING_TEMPLATES } from "@/core/wedding/catalog";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Download, ImagePlus, ShieldCheck } from "lucide-react";
import { PageStructuredData } from "@/components/site/page-structured-data";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { STUDIO_COLLECTIONS, STUDIO_HUB, type SeasonalCollection } from "@/config/design-studio";
import { CHRISTMAS_TEMPLATES, NEW_YEAR_TEMPLATES, studioThumbnail } from "@/core/design-studio/templates";
import { StudioGallery } from "./studio-gallery";
import styles from "./studio.module.css";

const templatesByCollection = { christmas: CHRISTMAS_TEMPLATES, "new-year": NEW_YEAR_TEMPLATES };
const allTemplates = [...CHRISTMAS_TEMPLATES, ...NEW_YEAR_TEMPLATES];

type Example = { label: string; text: string; lang?: string };
type FAQ = { q: string; a: string };

function StudioAnswers({ faqs, examples, heading }: { faqs: readonly FAQ[]; examples: readonly Example[]; heading: string }) {
  return <div className={styles.answers}>
    <section><h2>{heading}</h2><div className={styles.examples}>{examples.map(example =>
      <figure key={example.label} lang={example.lang}><figcaption>{example.label}</figcaption><blockquote>{example.text}</blockquote></figure>,
    )}</div></section>
    <section><h2>Frequently asked questions</h2><div className={styles.faq}>{faqs.map(faq =>
      <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>,
    )}</div></section>
  </div>;
}

function StudioHero({ collection }: { collection?: SeasonalCollection }) {
  const heading = collection?.h1 ?? STUDIO_HUB.h1;
  const heroIds = collection?.heroIds ?? ["christmas-memories", "emerald-christmas", "golden-celebration"];
  return <section className={styles.hero} data-collection={collection?.id ?? "hub"}>
    <div className={styles.heroInner}>
      <div className={styles.heroCopy}>
        {collection ? (
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
            <Link href={STUDIO_HUB.path}>Design Studio</Link>
            <ArrowRight aria-hidden size={13} />
            <span aria-current="page">{collection.name}</span>
          </nav>
        ) : <span className={styles.eyebrow}>The Shotexa stationery studio</span>}
        <h1>{heading}</h1>
        <p>{collection?.lead ?? "Make something worth sending. Create your own greeting card, invitation or welcome poster with original, editable stationery."}</p>
        <div className={styles.heroActions}>
          <a href={collection ? "#designs" : "#collections"} className={styles.primary}>{collection ? "Choose a design" : "Explore collections"} <ArrowDown aria-hidden size={17} /></a>
          {collection ? <a href="#wording" className={styles.textLink}>Greeting ideas <ArrowUpRight aria-hidden size={15} /></a> : <Link className={styles.textLink} href="/wedding-invitation-maker">Wedding Studio <ArrowUpRight aria-hidden size={15} /></Link>}
        </div>
        <p className={styles.privacyLine}><ShieldCheck aria-hidden size={17} /> Free to download · No signup · Made in your browser</p>
      </div>
      <div className={styles.showcase}>
        {heroIds.map((id, i) => {
          const template = allTemplates.find(item => item.id === id)!;
          return <Image key={id} src={studioThumbnail(id)} alt={template.description} width={480} height={672} unoptimized
            className={styles.sample} data-position={i} loading="eager" fetchPriority={i === 1 ? "high" : "auto"} />;
        })}
      </div>
    </div>
  </section>;
}

export function StudioHub() {
  return <>
    <PageStructuredData path={STUDIO_HUB.path} />
    <SiteHeader section="/design-studio" primaryAction={{ href: "#collections", label: "Browse collections" }} />
    <main className={styles.page}>
      <StudioHero />
      <section id="collections" className={styles.content}>
        <div className={styles.sectionHeading}><h2>Find your occasion</h2><p>Pick a collection to browse designs and open the editor.</p></div>
        <div className={styles.collections}>
          {STUDIO_COLLECTIONS.map((collection) => {
            const featured = allTemplates.find(template => template.id === collection.heroIds[1])!;
            return <Link key={collection.id} href={collection.path} className={styles.collection} prefetch={false}>
              <div className={styles.collectionArt} data-collection={collection.id}>
                <Image src={studioThumbnail(featured.id)} alt={featured.description} width={480} height={672} unoptimized />
              </div>
              <div className={styles.collectionCopy}><div><h3>{collection.name}</h3><p>{collection.deck}</p></div><ArrowUpRight aria-hidden size={22} /></div>
            </Link>;
          })}
          <Link href="/wedding-invitation-maker" className={styles.collection} prefetch={false}>
            <div className={styles.collectionArt} data-collection="wedding"><Image src="/wedding/previews/ivory-lotus.webp" alt="Ivory Lotus wedding card with green typography and painted lotus blossoms." width={480} height={672} sizes="(max-width: 600px) 38vw, 170px" /></div>
            <div className={styles.collectionCopy}><div><h3>Wedding Studio</h3><p>{WEDDING_TEMPLATES.length} wedding designs, from the first invitation to the reception.</p></div><ArrowUpRight aria-hidden size={22} /></div>
          </Link>
        </div>
      </section>
      <div className={styles.content}><StudioAnswers faqs={STUDIO_HUB.faqs} examples={STUDIO_HUB.examples} heading="Words to start with" /></div>
    </main>
    <SiteFooter />
  </>;
}

export function StudioCollectionPage({ collection }: { collection: SeasonalCollection }) {
  const templates = templatesByCollection[collection.id];
  const related = STUDIO_COLLECTIONS.find(item => item.id !== collection.id)!;
  return <>
    <PageStructuredData path={collection.path} />
    <SiteHeader section="/design-studio" primaryAction={{ href: "#designs", label: "Browse designs" }} />
    <main className={styles.page}>
      <StudioHero collection={collection} />
      <div className={styles.content}>
        <section id="designs">
          <div className={styles.sectionHeading}><div><h2>The {collection.name} collection</h2><p>{templates.length} designs · Choose one to open the editor</p></div><p>{collection.deck}</p></div>
          <StudioGallery name={collection.name} templates={templates} />
        </section>
        <section className={styles.make}>
          <h2>Make it yours</h2>
          <ol>
            <li><ImagePlus aria-hidden size={22} /><div><strong>Choose a design</strong><p>{collection.id === "christmas" ? "Pick an illustrated greeting or start a card with your family photo." : "Pick a greeting, party invitation or business card."}</p></div></li>
            <li><ArrowUpRight aria-hidden size={22} /><div><strong>Personalize it</strong><p>{collection.id === "christmas" ? "Write a message in English or Hindi and adjust the colors and type." : "Update the year and wording. Add party details or a company logo on the layouts that support them."}</p></div></li>
            <li><Download aria-hidden size={22} /><div><strong>Download it</strong><p>Save a PNG or JPG for social sharing or a PDF at the selected size for printing.</p></div></li>
          </ol>
        </section>
        <section id="wording" aria-label="Wording and help"><StudioAnswers faqs={collection.faqs} examples={collection.examples} heading={collection.name + " message ideas"} /></section>
        <nav className={styles.related} aria-label="More design collections">
          <Link href={related.path}>{related.name} cards <ArrowUpRight aria-hidden size={17} /></Link>
          <Link href="/wedding-invitation-maker">Wedding invitations <ArrowUpRight aria-hidden size={17} /></Link>
          <Link href="/privacy">How local processing works <ArrowUpRight aria-hidden size={17} /></Link>
        </nav>
      </div>
    </main>
    <SiteFooter />
  </>;
}

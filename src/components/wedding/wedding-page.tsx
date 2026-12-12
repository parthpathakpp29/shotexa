import { PageStructuredData } from "@/components/site/page-structured-data";
import Image from "next/image";
import Link from "next/link";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { WEDDING_PAGES, type WeddingPageConfig } from "@/config/wedding";
import { WEDDING_TEMPLATES } from "@/core/wedding/catalog";
import { orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import { WeddingStudio } from "./wedding-studio";
import styles from "./wedding.module.css";

export function WeddingPage({ config }: { config: WeddingPageConfig }) {
  const templates = config.occasion === "Wedding" ? WEDDING_TEMPLATES : WEDDING_TEMPLATES.filter(t => t.occasion === config.occasion);
  const featured=orderWeddingTemplates(templates).slice(0,3);
  return <>
    <PageStructuredData path={config.path} />
    <SiteHeader primaryAction={{ href: "#wedding-gallery", label: "Browse designs" }} />
    <main className={styles.page}>
      <header className={styles.hero}>
        <div><span className={styles.kicker}>SHOTEXA / WEDDING STUDIO</span><h1>{config.h1}</h1><p>{config.lead}</p>
        <div className={styles.heroActions}><a className={styles.primaryAction} href="#wedding-editor">Start personalising <span aria-hidden>↗</span></a><a className={styles.browseTemplates} href="#wedding-gallery">Browse {templates.length} designs <span aria-hidden>↓</span></a></div>
        <p className={styles.journey}>Choose a design <span aria-hidden>→</span> Make it yours <span aria-hidden>→</span> Download</p>
        <div className={styles.trust}><span>Entirely free</span><span>No watermark</span><span>No signup</span><span>Made in your browser</span></div></div>
        <a className={styles.heroShowcase} href="#wedding-gallery" aria-label="Browse Wedding Studio designs">{featured.map(t=><Image key={t.id} src={weddingPreviewPath(t.id)} alt={t.name + (t.occasion === "Welcome Board" ? " welcome board design" : " invitation design")} width={800} height={1120} sizes="(max-width: 999px) 86px, 125px" loading="eager" />)}</a>
      </header>
      <WeddingStudio key={config.path} config={config} />
      <section className={styles.section}><h2>{config.guideTitle}</h2><p>{config.guide}</p>
        <p>{config.planning.before}<Link href={config.planning.path} prefetch={false} className="underline underline-offset-4">{config.planning.label}</Link>{config.planning.after}</p>
        <div className={styles.steps}>{config.tips.map(tip => <article key={tip.title}><h3>{tip.title}</h3><p>{tip.body}</p></article>)}</div>
      </section>
      <section className={styles.section}><h2>A few things to know</h2><div className={styles.faq}>{config.faqs.map(faq => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}</div></section>
      <section className={styles.section}><span className={styles.kicker}>ONE CELEBRATION, MANY MOMENTS</span><h2>Plan the whole celebration.</h2>
        <nav className={styles.links} aria-label="Wedding Studio occasions">{WEDDING_PAGES.filter(page => page.path !== config.path).map(page => <Link key={page.path} href={page.path}>{page.h1}</Link>)}<Link href="/tools">More Shotexa tools</Link><Link href="/privacy">How local processing works</Link></nav>
      </section>
    </main><SiteFooter />
  </>;
}


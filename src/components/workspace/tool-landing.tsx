import { PageStructuredData } from "@/components/site/page-structured-data";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteFooter } from "@/components/site/site-footer";
import { WorkspaceSiteHeader } from "@/components/site/workspace-site-header";
import { Badge } from "@/components/ui/primitives";
import { TOOL_CONTENT } from "@/config/tool-content";
import { TOOLS, type ToolId } from "@/config/tools";
import { ToolEducation } from "./tool-education";
import { Uploader } from "./uploader";

/**
 * Tool entry page before any screenshot is loaded: real H1 + intent copy for search and the
 * shared uploader first, then the tool's explanation below it. Server component (the
 * uploader is a client island).
 */
export function ToolLanding({ tool, dropHint, children, variant, showEducation = true, fileLabel }: { tool: ToolId; dropHint?: string; children?: ReactNode; variant?: { id: string; name: string; h1: string; description: string }; showEducation?: boolean; fileLabel?: string }) {
  const t = TOOLS[tool];
  return (
    <>
      <PageStructuredData path={variant ? "/" + variant.id : t.route} />
      <WorkspaceSiteHeader />
      <main>
        <section className="mx-auto max-w-[880px] px-4 pb-12 pt-7 text-center sm:px-6 sm:pb-16 sm:pt-12">
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center justify-center gap-2 text-sm text-ink-3">
            <Link href="/" className="inline-flex min-h-10 items-center rounded-sm hover:text-accent-ink sm:min-h-8">Home</Link><span aria-hidden>/</span><Link href="/tools" className="inline-flex min-h-10 items-center rounded-sm hover:text-accent-ink sm:min-h-8">Tools</Link><span aria-hidden>/</span><span aria-current="page" className="text-ink">{variant?.name ?? t.name}</span>
          </nav>
          {t.status !== "live" && <Badge tone="neutral" className="mb-4">Coming soon</Badge>}
          <h1 className="t-display">{variant?.h1 ?? t.seo.h1}</h1>
          <p className="t-body mx-auto mt-4 max-w-xl text-ink-2">{variant?.description ?? t.seo.description}</p>
          <Uploader className="mx-auto mt-7 max-w-2xl" multipleHint={dropHint ?? TOOL_CONTENT[tool].dropHint} fileLabel={fileLabel} sample={tool === "stitch"} />
        </section>
        {children}
        {showEducation && t.status === "live" && <ToolEducation tool={tool} />}
      </main>
      <SiteFooter />
    </>
  );
}

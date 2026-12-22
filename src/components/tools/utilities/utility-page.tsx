import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { ToolIcon } from "@/components/brand";
import { PageStructuredData } from "@/components/site/page-structured-data";
import { ToolEducation } from "@/components/workspace/tool-education";
import { TOOLS } from "@/config/tools";
import type { UtilityId } from "@/config/utility-tools";

export function UtilityPage({ tool, children }: { tool: UtilityId; children: ReactNode }) {
  const config = TOOLS[tool];
  return <>
    <PageStructuredData path={config.route} />
    <main>
      <div className="mx-auto max-w-[1200px] px-4 pb-10 pt-5 sm:px-6 sm:pb-14 sm:pt-7">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-2">
          <ol className="flex flex-wrap items-center gap-x-1.5">
            <li><Link className="inline-flex min-h-10 items-center hover:text-accent-ink hover:underline" href="/">Home</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li><Link className="inline-flex min-h-10 items-center hover:text-accent-ink hover:underline" href="/tools">Tools</Link></li>
            <li aria-hidden><ChevronRight className="size-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">{config.name}</li>
          </ol>
        </nav>
        <header className="mb-5 mt-2 flex flex-wrap items-end justify-between gap-3 sm:mb-7 sm:mt-4">
          <div className="min-w-0">
            <h1 className="t-h1 flex items-center gap-3 text-balance">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-ink sm:size-12"><ToolIcon name={config.icon} className="size-6" aria-hidden /></span>
              {config.seo.h1}
            </h1>
            <p className="t-body mt-2 max-w-3xl text-ink-2">{config.summary}</p>
          </div>
          <Link href="/privacy" className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-accent-ink underline-offset-4 hover:underline"><ShieldCheck className="size-4" aria-hidden />Runs on your device</Link>
        </header>
        {children}
      </div>
      <ToolEducation tool={tool} />
    </main>
  </>;
}

import { PageStructuredData } from "@/components/site/page-structured-data";
import { StudioDiscovery } from "@/components/design-studio/studio-discovery";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ToolIcon } from "@/components/brand";
import { SiteFooter } from "@/components/site/site-footer";
import { WorkspaceSiteHeader } from "@/components/site/workspace-site-header";
import { Badge, SectionHeading } from "@/components/ui/primitives";
import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { staticMetadata } from "@/config/routes";
import { TOOL_GROUPS, TOOLS, UPCOMING_TOOLS, type ToolId } from "@/config/tools";
import { cn } from "@/lib/cn";

export const metadata = staticMetadata("/tools");

function ToolCard({ id }: { id: ToolId }) {
  const t = TOOLS[id];
  const upcoming = t.status !== "live";
  return (
    <li>
      {/* A compact row on phones (18 tall cards is a lot of scrolling), a card from sm up. */}
      <Link
        href={t.route}
        className={cn(
          "group grid h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 rounded-xl border p-4 shadow-xs transition-colors hover:border-accent-line sm:flex sm:flex-col sm:items-stretch sm:p-6",
          upcoming ? "border-line bg-surface-3" : "border-line bg-surface",
        )}
      >
        <span className="flex items-center justify-between">
          <span
            className={cn(
              "inline-flex size-10 items-center justify-center rounded-md border",
              upcoming ? "border-line bg-surface-2 text-ink-3" : "border-accent-line bg-accent-soft text-accent",
            )}
          >
            <ToolIcon name={t.icon} className="size-[18px]" />
          </span>
          {upcoming ? (
            <Badge tone="neutral" className="max-sm:hidden">Coming soon</Badge>
          ) : null}
        </span>
        <span className="min-w-0 sm:mt-5 sm:flex sm:flex-1 sm:flex-col">
          <span className={cn("t-h3 block max-sm:text-lg max-sm:leading-snug", upcoming && "text-ink-2")}>{t.name}</span>
          <span className="t-body-sm mt-0.5 block text-ink-2 sm:mt-2 sm:flex-1">{t.summary}</span>
          {upcoming ? (
            <span className="t-body-sm mt-1 block text-ink-3 sm:mt-4">Not available yet</span>
          ) : (
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink max-sm:hidden">
              Open <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          )}
        </span>
        <ArrowRight aria-hidden className="size-4 text-ink-3 sm:hidden" />
      </Link>
    </li>
  );
}

export default function ToolsPage() {
  return (
    <>
      <PageStructuredData path="/tools" />
      <WorkspaceSiteHeader />
      <main className="mx-auto max-w-[1100px] px-4 py-14 sm:px-6 sm:py-20">
        <SectionHeading level={1} title="Screenshot, Image, PDF" accent="and QR Tools" lead="Edit a screenshot in the connected workspace or open a local tool for photos, documents and QR codes." />
        <nav aria-label="Tool categories" className="mx-auto mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
          {TOOL_GROUPS.map(group => <a key={group.id} href={`#tool-group-${group.id}`} className="inline-flex min-h-11 items-center rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink-2 hover:border-accent-line hover:text-accent-ink">{group.label}</a>)}
        </nav>
        {TOOL_GROUPS.map((group) => (
          <section id={`tool-group-${group.id}`} key={group.id} className="mt-10 scroll-mt-20 sm:mt-14">
            <h2 className="t-h2">{group.label}</h2>
            <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {group.tools.map((id) => (
                <ToolCard key={id} id={id} />
              ))}
            </ul>
          </section>
        ))}
        <section id="format-converters" className="mt-10 scroll-mt-20 sm:mt-14">
          <h2 className="t-h2">Format converters</h2>
          <ul className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {FORMAT_CONVERSION_LIST.map((conversion) => (
              <li key={conversion.id}>
                <Link href={`/${conversion.id}`} prefetch={false} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-medium shadow-xs transition-colors hover:border-accent-line hover:text-accent-ink">
                  {conversion.name} <ArrowRight aria-hidden className="size-4 shrink-0 text-ink-3" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        {UPCOMING_TOOLS.length > 0 && (
          <section className="mt-16 border-t border-line pt-12">
            <h2 className="t-h2 text-ink-2">Coming soon</h2>
            <p className="t-body-sm mt-2 max-w-xl text-ink-3">These routes already keep your workspace, so your screenshots carry over — the tools themselves are still being built.</p>
            <ul className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
              {UPCOMING_TOOLS.map((id) => (
                <ToolCard key={id} id={id} />
              ))}
            </ul>
          </section>
        )}
        <StudioDiscovery />
      </main>
      <SiteFooter />
    </>
  );
}

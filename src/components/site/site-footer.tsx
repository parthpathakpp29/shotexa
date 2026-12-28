import Link from "next/link";
import { Logo } from "@/components/brand";
import { Kbd } from "@/components/ui/kbd";
import { Badge } from "@/components/ui/primitives";
import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { TOOL_GROUPS, TOOLS } from "@/config/tools";
import { isIndexable, SITE, SUPPORT_EMAIL } from "@/config/site";
import { AnalyticsPreferencesButton } from "./analytics-consent";

const footerLink = "t-body-sm flex min-h-10 items-center rounded-sm text-white/75 hover:text-white hover:underline hover:underline-offset-4 sm:min-h-8";
const moreLinks = [
  ["Design Studio", "/design-studio"],
  ["Wedding Studio", "/wedding-invitation-maker"],
  ["All tools", "/tools"],
  ["Workflows", "/workflows"],
  ["Alternatives", "/alternatives"],
  ["About Shotexa", "/about"],
  ...(SUPPORT_EMAIL ? [["Contact", "/contact"]] : []),
  ["How local processing works", "/privacy"],
];

export function SiteFooter() {
  return (
    <footer data-testid="site-footer" className="border-t border-dark bg-dark text-white">
      <div className="mx-auto max-w-[1200px] px-4 pt-9 sm:px-6 sm:pt-12">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2 border-b border-white/15 pb-6">
          <Logo className="shrink-0 [&>span]:text-white" />
          <p className="t-body-sm max-w-sm text-white/75">Screenshot, image, PDF and QR tools, plus printable designs.</p>
          <Badge tone="accent" dot className="border-accent/40 bg-accent/10 text-[#ffbf9f] md:ml-auto">
            {SITE.trustLine}
          </Badge>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 py-7 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-[repeat(6,minmax(0,1fr))_minmax(0,1.2fr)] lg:py-9">
          {/* Grouped from the registry: a new live tool appears here automatically. */}
          {TOOL_GROUPS.map((group) => (
            <nav key={group.id} aria-label={group.label}>
              <p className="t-micro mb-2 text-white/85">{group.label}</p>
              <ul>
                {group.tools.map((id) => (
                  <li key={id}>
                    <Link href={TOOLS[id].route} className={footerLink}>
                      {TOOLS[id].name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <nav aria-label="More">
            <p className="t-micro mb-2 text-white/85">More</p>
            <ul>
              {moreLinks.map(([label, href]) => <li key={href}><Link href={href} className={footerLink}>{label}</Link></li>)}
              {isIndexable() && <li><AnalyticsPreferencesButton /></li>}
            </ul>
          </nav>
          <div className="max-md:hidden">
            <p className="t-micro mb-3 text-white/85">Shortcuts</p>
            <dl className="space-y-2.5">
              {[
                ["Paste screenshot", "⌘V"],
                ["Choose files", "⌘O"],
                ["Export", "⌘S"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-2">
                  <dt className="t-mono text-[12px] text-white/65">{k}</dt>
                  <dd>
                    <Kbd>{v}</Kbd>
                  </dd>
                </div>
            ))}
          </dl>
          <p className="t-mono mt-3 text-[11px] text-white/55">Ctrl on Windows and Linux</p>
        </div>
        </div>
        <nav aria-label="Format converters" className="flex flex-wrap items-center gap-x-5 pb-5">
          <p className="t-micro mr-1 text-white/85 max-sm:w-full">Format converters</p>
          {FORMAT_CONVERSION_LIST.map((conversion) => <Link key={conversion.id} href={`/${conversion.id}`} prefetch={false} className={footerLink}>{conversion.name}</Link>)}
        </nav>
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-6 sm:px-6">
        <p className="t-mono text-[12px] text-white/55">© {new Date().getFullYear()} Shotexa. Your screenshots are processed in your browser.</p>
        <p className="t-mono flex items-center gap-2 text-[12px] text-white/55">
          <span aria-hidden className="size-1.5 rounded-full bg-accent" />
          Local browser engine
        </p>
      </div>
    </footer>
  );
}

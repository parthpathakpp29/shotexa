/**
 * Homepage content sections (server components). Copy is deliberately factual: only what
 * Shotexa actually does, no invented users, logos, certifications or offline claims.
 */
import { ArrowRight, Check, Minus, SlidersHorizontal, Sparkles, Lock, ClipboardPaste, FileText, Rows2, ScanText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ToolIcon } from "@/components/brand";
import { SectionHeading } from "@/components/ui/primitives";
import { ScrollTable } from "@/components/ui/scroll-table";
import { LIVE_TOOLS, TOOL_GROUPS, TOOLS, UPCOMING_TOOLS } from "@/config/tools";
import { ChooseScreenshotsButton } from "./choose-button";
import { Uploader } from "@/components/workspace/uploader";

export function Hero() {
  return (
    <section data-testid="home-hero" className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent-soft),transparent)]" />
      <div className="relative mx-auto max-w-[880px] px-4 pb-10 pt-9 text-center sm:px-6 sm:pb-12 sm:pt-16">
        <h1 className="t-display text-balance">
          Everything You Need for <em className="text-accent">Screenshots</em>
        </h1>
        <p className="t-body mx-auto mt-5 max-w-xl text-ink-2">Stitch screenshots, hide sensitive information, extract text and compile PDFs — directly in your browser.</p>
        <Uploader className="mx-auto mt-7 max-w-2xl sm:mt-9" multipleHint="Drag screenshots here" />
        <ul aria-label="Image, PDF and QR tools" className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
          {(["image-resizer", "compress-pdf", "jpg-to-pdf", "merge-pdf", "qr-code-generator"] as const).map(id => (
            <li key={id}><Link href={TOOLS[id].route} prefetch={false} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-surface px-3 text-sm font-medium text-ink-2 hover:border-accent-line hover:text-accent-ink">
              <ToolIcon name={TOOLS[id].icon} className="size-4 text-accent-ink" />{TOOLS[id].name}
            </Link></li>
          ))}
        </ul>
        <Link href="/design-studio" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-sm font-medium text-accent-ink hover:underline hover:underline-offset-4">
          Browse Design Studio templates <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}

export function ProductDemoTranscript() {
  return (
    <details className="mt-4 max-w-2xl rounded-lg border border-line bg-surface px-4">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-accent-ink">Read the product tour</summary>
      <ol className="t-body-sm list-decimal space-y-3 pb-4 pl-5 text-ink-2">
        <li><strong className="text-ink">Add a screenshot.</strong> A chart screenshot opens in the workspace with a thumbnail at the left and the image preview in the centre. The workspace suggests tools, including Safe Share, Extract Text and PDF.</li>
        <li><strong className="text-ink">Hide details.</strong> In the Blur tool, draw regions over the chart’s summary values. The controls offer blur, pixelate and blackout. The preview shows one area blurred and another covered with a solid black block.</li>
        <li><strong className="text-ink">Make a PDF.</strong> With two screenshots in the file list, the page preview shows how the images will be divided. Review the suggested pagination, adjust a page break and use Export PDF when ready.</li>
        <li><strong className="text-ink">Style the screenshot.</strong> In Beautifier, a browser frame and orange background surround the chart. The preview updates as the frame and layout settings change.</li>
        <li><strong className="text-ink">Split a long screenshot.</strong> The Split tool previews two pieces. Equal mode divides the image into sections. In Custom mode, drag the horizontal guide and review the resulting piece sizes before export.</li>
        <li><strong className="text-ink">Join screenshots.</strong> Smart Stitch scans two screenshots for overlap. The demo shows a pair with no confident shared area, so the images appear one after another. Review the seam, adjust the alignment if needed and use Export stitched image.</li>
      </ol>
    </details>
  );
}

const PRINCIPLES: { icon: ReactNode; title: string; body: string; points: string[] }[] = [
  {
    icon: <Sparkles />,
    title: "Smart",
    body: "Shotexa looks at what you add and suggests the right next step — like joining screenshots that overlap.",
    points: ["Overlap detection", "Helps avoid repeated headers and footers", "Confidence shown, never hidden"],
  },
  {
    icon: <SlidersHorizontal />,
    title: "Controllable",
    body: "Every automatic result can be reviewed and adjusted before you export it.",
    points: ["Move the join by hand", "Overlay and difference views", "Undo and redo"],
  },
  {
    icon: <Lock />,
    title: "Private",
    body: "Screenshots are processed by your browser on your device, not on our servers.",
    points: ["No upload for processing", "No account needed", "Cleared when you close the tab"],
  },
];

export function PrinciplesSection() {
  return (
    <section data-testid="home-principles" className="py-20 sm:py-24">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
        <SectionHeading title="Smart. Controllable." accent="Private." lead="Automatic where it helps, precise controls when you need them, and private by default." align="left" />
        <div className="mt-12 grid gap-8 md:grid-cols-3 md:gap-0">
          {PRINCIPLES.map((p) => (
            <article key={p.title} className="h-full border-l border-line pl-5 first:border-l-0 first:pl-0 md:px-7 md:first:pl-0 md:last:pr-0">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-9 items-center justify-center rounded-md bg-accent-soft text-accent [&_svg]:size-[18px]">{p.icon}</span>
              </div>
              <h3 className="t-h3 mt-8">{p.title}</h3>
              <p className="t-body-sm mt-2 max-w-xs text-ink-2">{p.body}</p>
              <ul className="mt-6 space-y-2 border-t border-line pt-4">
                {p.points.map((x) => (
                  <li key={x} className="flex items-center gap-2 text-[13px] text-ink">
                    <Check aria-hidden className="size-3.5 shrink-0 text-accent" /> {x}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const ACTIONS: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <ClipboardPaste />, title: "Paste or drop", body: "Add screenshots straight from your clipboard or files." },
  { icon: <Rows2 />, title: "Stitch or combine", body: "Join overlapping captures, or arrange separate ones in one image." },
  { icon: <ShieldCheck />, title: "Redact or blur", body: "Review any suggested regions, then use opaque Blackout for sensitive details. The exported copy also removes image metadata." },
  { icon: <ScanText />, title: "Extract text", body: "Read the text from the result and copy or download it." },
  { icon: <FileText />, title: "Export a PDF", body: "Save a PDF with clean page breaks — searchable when you need it." },
];

export function ContinuousSection() {
  return (
    <section className="border-y border-line bg-surface-3/60 py-20 sm:py-24">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
        <SectionHeading eyebrow="One workspace" title="One Screenshot," accent="Continuous Actions" lead="Each result stays in this tab, ready for the next tool without adding the file again." />
        <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ACTIONS.map((a, i) => (
            <li key={a.title} className="relative rounded-lg border border-line bg-surface p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="t-micro text-accent-ink">Step {i + 1}</span>
                <span aria-hidden className="text-ink-3 [&_svg]:size-[18px]">
                  {a.icon}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg">{a.title}</h3>
              <p className="t-body-sm mt-1.5 text-ink-2">{a.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/**
 * Compact index of everything that actually works today, grouped by the registry categories.
 * Deliberately quieter than the hero and workflow sections: it is a directory, not a pitch.
 */
const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];

export function ToolIndexSection() {
  // Counted from the registry, so the headline can never overstate or lag the toolbox.
  const count = LIVE_TOOLS.length;
  return (
    <section data-testid="home-toolbox" className="py-20 sm:py-24">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
        <SectionHeading title={`${NUMBER_WORDS[count] ?? count} tools.`} accent="One workspace." lead="Add your screenshots once, then move between tools in the same tab." align="left" />
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-line bg-surface md:grid-cols-2 lg:grid-cols-4">
          {TOOL_GROUPS.map((group) => (
            <div key={group.id} className="h-full border-b border-line last:border-b-0 md:border-r md:[&:nth-child(2)]:border-r-0 lg:border-b-0 lg:[&:nth-child(2)]:border-r lg:last:border-r-0">
            <div className="h-full p-5 sm:p-6">
              <p className="text-xs font-semibold tracking-[0.06em] text-ink-2">{group.label}</p>
              <ul className="mt-4 divide-y divide-line">
                {group.tools.map((id) => (
                  <li key={id}>
                    <Link href={TOOLS[id].route} className="group flex min-h-[58px] items-center gap-3 py-2 transition-colors hover:text-accent-ink">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface-3 text-ink-2 transition-colors group-hover:border-accent-line group-hover:bg-accent-soft group-hover:text-accent">
                        <ToolIcon name={TOOLS[id].icon} className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-ink">{TOOLS[id].name}</span>
                        <span className="t-body-sm block text-ink-3 max-md:line-clamp-2 md:truncate">{TOOLS[id].summary}</span>
                      </span>
                      <ArrowRight aria-hidden className="ml-auto size-4 shrink-0 text-ink-3 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-accent" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            </div>
          ))}
        </div>
        <p className="t-body-sm mt-6 text-ink-3">
          {/* Only promise "coming" tools while the registry actually has some. */}
          {UPCOMING_TOOLS.length > 0 ? "More tools are on the way — " : "Every tool works on the same workspace — "}
          <Link href="/tools" className="font-medium text-accent-ink hover:underline">
            {UPCOMING_TOOLS.length > 0 ? "see what’s coming" : "see them all"}
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

const COMPARISON: { feature: string; shotexa: string; upload: string }[] = [
  { feature: "Where files are processed", shotexa: "In your browser, on your device", upload: "On the provider’s servers" },
  { feature: "Upload needed", shotexa: "No", upload: "Yes" },
  { feature: "Account needed", shotexa: "No", upload: "Often" },
  { feature: "What happens to your files", shotexa: "Cleared when you close or refresh the tab", upload: "Depends on the provider’s retention policy" },
  { feature: "Stitch review", shotexa: "Confidence, seam view and manual adjustment", upload: "Varies" },
];

export function PrivacySection() {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-[1100px] px-4 sm:px-6">
        <SectionHeading eyebrow="Privacy & security" title="Built to Protect" accent="Your Private Data" lead="Many online image tools upload your screenshots to a server to process them. Shotexa does the work inside your browser instead." />
        <ScrollTable label="Privacy comparison" className="mt-8 sm:mt-12">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <caption className="sr-only">How Shotexa compares with upload-based image tools</caption>
            <thead>
              <tr className="border-b border-line bg-surface-3">
                <th scope="col" className="t-micro px-5 py-4 font-normal text-ink-3">
                  Feature
                </th>
                <th scope="col" className="t-micro bg-accent-soft/60 px-5 py-4 font-normal text-accent-ink">
                  Shotexa · in your browser
                </th>
                <th scope="col" className="t-micro px-5 py-4 font-normal text-ink-3">
                  Typical upload-based tools
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((r) => (
                <tr key={r.feature} className="border-b border-line last:border-0">
                  <th scope="row" className="px-5 py-4 font-medium text-ink">
                    {r.feature}
                  </th>
                  <td className="bg-accent-soft/30 px-5 py-4 text-ink">
                    <span className="inline-flex items-start gap-2">
                      <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" /> {r.shotexa}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-ink-2">
                    <span className="inline-flex items-start gap-2">
                      <Minus aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-3" /> {r.upload}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollTable>
      </div>
    </section>
  );
}

export const FAQ: { q: string; a: string }[] = [
  {
    q: "How does Shotexa work without uploading my screenshots?",
    a: "Shotexa runs inside your web browser. When you paste or choose a screenshot, the file is read into this tab’s memory and processed with your browser’s own image engine — it isn’t sent to a server for processing.",
  },
  {
    q: "What happens to my screenshots when I leave?",
    a: "They stay available while you move between Shotexa tools in the same tab. Closing or refreshing the tab clears them. Shotexa doesn’t save your screenshots anywhere.",
  },
  {
    q: "How does Smart Stitch find the overlap?",
    a: "It compares neighbouring screenshots to find where the content repeats, ignoring fixed headers and footers that appear in every capture. It tells you how confident it is, and you can move the join yourself before exporting.",
  },
  {
    q: "Which formats and sizes are supported?",
    a: "PNG, JPEG and WebP. Very large images depend on your device’s memory, and batch processing accepts up to 50 files at a time. Tall stitched images are exported as PNG in sections when needed, and Shotexa tells you if something is too large to process.",
  },
];

export function FaqSection() {
  return (
    <section className="border-t border-line bg-surface-3/60 py-20 sm:py-24">
      <div className="mx-auto max-w-[760px] px-4 sm:px-6">
        <SectionHeading eyebrow="Common questions" title="Frequently Asked" accent="Questions" lead="Everything you need to know about how Shotexa keeps your screenshots private and simple." />
        <div className="mt-10 space-y-3">
          {FAQ.map((f, i) => (
            <details key={f.q} open={i === 0} className="group rounded-lg border border-line bg-surface shadow-xs">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-display text-[1.0625rem] [&::-webkit-details-marker]:hidden">
                {f.q}
                <span aria-hidden className="t-mono text-ink-3 transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="t-body-sm border-t border-line px-5 py-4 text-ink-2">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-8 rounded-xl bg-dark p-8 text-white shadow-md sm:p-12 md:flex-row md:items-center">
        <div>
          <p className="t-micro text-[#f0a584]">Ready to start</p>
          <h2 className="t-h1 mt-3 text-white">
            Paste any screenshot to <span className="text-[#f0a584]">begin.</span>
          </h2>
          <p className="t-body mt-3 text-white/70">No signup. Your screenshots stay on your device.</p>
        </div>
        <ChooseScreenshotsButton />
      </div>
    </section>
  );
}

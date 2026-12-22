import Link from "next/link";
import { PageStructuredData } from "@/components/site/page-structured-data";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/about");

export default function AboutPage() {
  return <main className="mx-auto max-w-[850px] px-4 py-10 sm:px-6 sm:py-16">
    <PageStructuredData path="/about" />
    <h1 className="t-h1">About Shotexa</h1>
    <p className="t-body mt-4 text-ink-2">Shotexa is a browser toolbox for screenshots, images, PDFs, QR codes and printable designs. Start with a screenshot to stitch, annotate or redact, or open a dedicated workspace for a photo, PDF or QR code.</p>
    <h2 className="t-h2 mt-8">How the browser workspace works</h2>
    <p className="t-body mt-3 text-ink-2">A local tool reads files directly from the browser and keeps working data in memory. OCR and other tools may download software assets and models. The tools export downloadable files from the same tab. All local tools are free, with no required signup or watermark.</p>
    <h2 className="t-h2 mt-8">Check a result before using it</h2>
    <p className="t-body mt-3 text-ink-2">Use the reported byte count to check an upload limit, open exported PDFs in a reader, and scan a physical proof before printing QR codes in quantity. Each tool page explains its formats, workflow and limits.</p>
    <ul className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent-ink">
      <li><Link href="/tools" className="underline underline-offset-4">Tool directory</Link></li>
      <li><Link href="/privacy" className="underline underline-offset-4">Privacy and analytics choices</Link></li>
      <li><Link href="/workflows" className="underline underline-offset-4">Screenshot workflow guides</Link></li>
    </ul>
  </main>;
}

import { PageStructuredData } from "@/components/site/page-structured-data";
import { SiteFooter } from "@/components/site/site-footer";
import { WorkspaceSiteHeader } from "@/components/site/workspace-site-header";
import { SectionHeading } from "@/components/ui/primitives";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/privacy");

const POINTS = [
  {
    title: "Your files are processed on your device",
    body: "When you paste, drop or choose a file, your browser reads it into this tab’s memory. Editing, previews, document processing, QR scanning and exports happen in your browser.",
  },
  {
    title: "Local workspace and optional storage",
    body: "Screenshots stay available while you move between local tools in the same tab. Closing or refreshing clears the workspace. Saved preferences and Brand Kits remain in this browser.",
  },
  {
    title: "No account",
    body: "You don’t need to sign up or sign in to use Shotexa.",
  },
  {
    title: "What is downloaded to your browser",
    body: "Like any website, Shotexa’s pages and code are downloaded from our servers. Your browser downloads the larger engines from Shotexa as needed, including Smart Stitch alignment, text recognition and its language data, and the background-removal model and runtime.",
  },
  {
    title: "Reading, analysing and comparing happen locally too",
    body: "Extracting text, finding likely sensitive details, pulling tables out of a screenshot, removing a background and comparing two screenshots all run in this tab. The recognised text, the detected findings and the comparison results are never sent anywhere, and nothing falls back to a server if your device cannot do the work.",
  },
  {
    title: "Exports",
    body: "Local exports are created in your browser and saved through your browser’s normal download.",
  },
  {
    title: "PDF transfers and QR camera access",
    body: "Opening a generated PDF in the compressor passes the result through memory in the current tab. QR scanning starts the camera only after you request it and grant permission. Camera frames, generated QR contents, scanned values and logos stay on your device.",
  },
  {
    title: "Cookieless Vercel Analytics",
    body: "Where permitted, Vercel Web Analytics automatically counts visits to known public pages for basic traffic statistics. It does not use cookies. Vercel may process the public page URL, time, referring site, approximate location, browser, operating system and device type, and uses a short-lived request hash to estimate visitors. Shotexa strips query strings, fragments and credentials from page URLs and excludes unknown routes and unsafe referrers. We do not send screenshots, filenames, recognised text, detected secrets, extracted data or workflow inputs.",
  },
  {
    title: "Optional Google Analytics",
    body: "Google Analytics 4 loads after you explicitly accept it. It counts public page views and a fixed list of actions: opening a tool page, adding a file, starting, finishing, cancelling or failing to process it, downloading or copying a result, starting a batch, finishing a workflow and moving from one tool to another. An action can also carry the tool’s name, the type of processing, a rough duration such as under 2 seconds and a general reason for a failure. Events exclude filenames, file contents, file sizes, QR values and extracted text. Google may receive standard browser and device information. Shotexa disables advertising consent, advertising personalisation and Google Signals.",
  },
  {
    title: "Your analytics choice",
    body: "Accept Google Analytics enables Google Analytics; Reject Google Analytics or ignoring the choice keeps it off. This choice does not change Vercel Analytics. Earlier Vercel opt-outs remain honored. Your Google choice is saved in this browser's local storage and can be changed through Analytics choices in the footer. Rejecting Google after accepting reloads the page to stop its tag. None of these choices affects the screenshot tools.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageStructuredData path="/privacy" />
      <WorkspaceSiteHeader />
      <main className="mx-auto max-w-[760px] px-4 py-14 sm:px-6 sm:py-20">
        <SectionHeading level={1} align="left" title="How Shotexa Keeps" accent="Files Local" lead="What happens to your files and how analytics choices work." />
        <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-surface shadow-xs">
          {POINTS.map((p) => (
            <section key={p.title} className="px-6 py-5">
              <h2 className="t-h3">{p.title}</h2>
              <p className="t-body-sm mt-2 text-ink-2">{p.body}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

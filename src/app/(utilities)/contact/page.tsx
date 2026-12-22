import Link from "next/link";
import { notFound } from "next/navigation";
import { PageStructuredData } from "@/components/site/page-structured-data";
import { SUPPORT_EMAIL } from "@/config/site";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/contact");

export default function ContactPage() {
  if (!SUPPORT_EMAIL) notFound();
  return <main className="mx-auto max-w-[850px] px-4 py-10 sm:px-6 sm:py-16">
    <PageStructuredData path="/contact" />
    <h1 className="t-h1">Contact Shotexa</h1>
    <p className="t-body mt-4 text-ink-2">For tool questions, browser compatibility issues and privacy inquiries, email the Shotexa team. Include the tool name, browser and operating system. Use a synthetic example if the original file contains private information.</p>
    <a className="mt-4 inline-flex min-h-11 items-center break-all font-medium text-accent-ink underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
    <p className="mt-6 text-sm text-ink-2">Read more about <Link className="font-medium text-accent-ink underline underline-offset-4" href="/privacy">local processing and analytics</Link>.</p>
  </main>;
}

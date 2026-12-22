import type { Metadata, Viewport } from "next";
import { isIndexable, SITE, SOCIAL_IMAGE } from "@/config/site";
import { Toaster } from "@/components/ui/toaster";
import { AnalyticsConsent } from "@/components/site/analytics-consent";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Shotexa | Private Screenshot, Image and PDF Tools", template: "%s" },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: "/", images: [SOCIAL_IMAGE] },
  twitter: { card: "summary_large_image" },
  robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#f8f6f1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <head>
        <link rel="preload" href="/vendor/fonts/v1/PlayfairDisplay-Medium.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/vendor/fonts/v1/Inter-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-dvh bg-page text-ink">
        {children}
        <Toaster />
        <AnalyticsConsent enabled={isIndexable()} />
      </body>
    </html>
  );
}

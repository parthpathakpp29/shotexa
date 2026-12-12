import { PageStructuredData } from "@/components/site/page-structured-data";
import { WeddingDiscovery } from "@/components/wedding/wedding-discovery";
import { HomeView } from "@/components/home/home-view";
import { ProductDemoSection } from "@/components/home/product-demo";
import { ContinuousSection, FaqSection, FinalCta, Hero, PrinciplesSection, PrivacySection, ToolIndexSection } from "@/components/home/sections";
import { WorkflowSection } from "@/components/home/workflow";
import { SiteFooter } from "@/components/site/site-footer";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/");

export default function HomePage() {
  return (
    <HomeView
      marketing={
        <>
      <link rel="preload" href="/vendor/fonts/v1/PlayfairDisplay-Italic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
          <PageStructuredData path="/" />
          <Hero />
          <ProductDemoSection />
          <WorkflowSection />
          <ToolIndexSection />
          <WeddingDiscovery />
          <PrinciplesSection />
          <ContinuousSection />
          <PrivacySection />
          <FaqSection />
          <FinalCta />
        </>
      }
      footer={<SiteFooter />}
    />
  );
}

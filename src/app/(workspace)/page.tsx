import { PageStructuredData } from "@/components/site/page-structured-data";
import { StudioDiscovery } from "@/components/design-studio/studio-discovery";
import { HomeView } from "@/components/home/home-view";
import { ProductDemoSection } from "@/components/home/product-demo";
import { ContinuousSection, FaqSection, FinalCta, Hero, PrinciplesSection, PrivacySection, ProductDemoTranscript, ToolIndexSection } from "@/components/home/sections";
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
          <ProductDemoSection><ProductDemoTranscript /></ProductDemoSection>
          <WorkflowSection />
          <ToolIndexSection />
          <StudioDiscovery />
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

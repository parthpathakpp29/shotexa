import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { STATIC_ROUTES } from "@/config/routes";
import { SITE } from "@/config/site";
import { toolByRoute } from "@/config/tools";
import { WEDDING_PAGES } from "@/config/wedding";
import { WEDDING_TEMPLATES } from "@/core/wedding/catalog";
import { orderWeddingTemplates, weddingPreviewPath } from "@/core/wedding/discovery";
import { STUDIO_COLLECTIONS, STUDIO_HUB, STUDIO_PAGES } from "@/config/design-studio";

const organizationId = SITE.url + "/#organization";
const websiteId = SITE.url + "/#website";

export function PageStructuredData({ path }: { path: string }) {
  const route = STATIC_ROUTES.find((entry) => entry.path === path);
  const tool = toolByRoute(path);
  const metadata = route ?? (tool?.status === "live" ? tool.seo : undefined);
  if (!metadata) return null;

  const conversion = FORMAT_CONVERSION_LIST.find((entry) => "/" + entry.id === path);
  const wedding = WEDDING_PAGES.find((entry) => entry.path === path);
  const studio = STUDIO_PAGES.find(entry => entry.path === path);
  const studioCollection = STUDIO_COLLECTIONS.find(entry => entry.path === path);
  const appName = tool?.seo.h1 ?? conversion?.h1 ?? wedding?.h1 ?? studioCollection?.h1;
  const breadcrumbName = tool?.name ?? conversion?.name ?? studioCollection?.name;
  const url = path === "/" ? SITE.url : SITE.url + path;
  const applicationId = url + "#application";
  const breadcrumbId = url + "#breadcrumb";
  const collection = path === STUDIO_HUB.path || path === "/tools" || path === "/alternatives" || path === "/workflows";

  const graph: object[] = [
    {
      "@type": collection ? "CollectionPage" : "WebPage",
      "@id": url + (path === "/" ? "/#webpage" : "#webpage"),
      url,
      name: metadata.title,
      description: metadata.description,
      inLanguage: "en",
      isPartOf: { "@id": websiteId },
      ...(appName && { mainEntity: { "@id": applicationId } }),
      ...(breadcrumbName && { breadcrumb: { "@id": breadcrumbId } }),
    },
  ];

  if (path === "/") {
    graph.push(
      { "@type": "Organization", "@id": organizationId, name: SITE.name, url: SITE.url },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE.name,
        url: SITE.url,
        inLanguage: "en",
        publisher: { "@id": organizationId },
      },
    );
  }

  if (appName) {
    graph.push({
      "@type": tool?.standalone ? ["WebApplication", "SoftwareApplication"] : "WebApplication",
      "@id": applicationId,
      url,
      name: appName,
      description: metadata.description,
      applicationCategory: tool?.category === "utilities" ? "UtilitiesApplication" : tool?.standalone && tool.category === "documents" ? "BusinessApplication" : "MultimediaApplication",
      ...(tool?.standalone && {
        browserRequirements: tool.id === "heic-to-jpg" ? "A browser with native HEIC image decoding" : "A modern browser with JavaScript enabled",
        isAccessibleForFree: true,
      }),
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      publisher: { "@id": organizationId },
    });
  }

  if (breadcrumbName) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": breadcrumbId,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
        { "@type": "ListItem", position: 2, name: studioCollection ? "Design Studio" : "Tools", item: SITE.url + (studioCollection ? STUDIO_HUB.path : "/tools") },
        { "@type": "ListItem", position: 3, name: breadcrumbName, item: url },
      ],
    });
  }

  if (wedding) {
    const templates = orderWeddingTemplates(WEDDING_TEMPLATES.filter(template => wedding.occasion === "Wedding" || template.occasion === wedding.occasion));
    graph.push({
      "@type": "ItemList",
      "@id": url + "#wedding-gallery",
      name: wedding.galleryTitle,
      numberOfItems: templates.length,
      itemListElement: templates.map((template, i) => ({
        "@type": "ListItem", position: i + 1,
        item: {
          "@type": "CreativeWork", name: template.name, description: template.description,
          url: url + "#" + template.id,
          image: SITE.url + weddingPreviewPath(template.id),
        },
      })),
    });
  }

  if (studio) {
    graph.push({
      "@type": "FAQPage",
      "@id": url + "#faq",
      isPartOf: { "@id": url + "#webpage" },
      mainEntity: studio.faqs.map(faq => ({
        "@type": "Question", name: faq.q, acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }

  if (path === STUDIO_HUB.path) {
    const entries = [...STUDIO_COLLECTIONS, { name: "Wedding Studio", path: "/wedding-invitation-maker" }];
    graph.push({
      "@type": "ItemList",
      "@id": url + "#collections",
      name: "Design Studio collections",
      itemListElement: entries.map((entry, i) => ({
        "@type": "ListItem", position: i + 1, name: entry.name, url: SITE.url + entry.path,
      })),
    });
  }

  return <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }}
  />;
}

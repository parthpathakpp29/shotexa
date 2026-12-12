import { FORMAT_CONVERSION_LIST } from "@/config/format-conversions";
import { STATIC_ROUTES } from "@/config/routes";
import { SITE } from "@/config/site";
import { toolByRoute } from "@/config/tools";
import { WEDDING_PAGES } from "@/config/wedding";

const organizationId = SITE.url + "/#organization";
const websiteId = SITE.url + "/#website";

export function PageStructuredData({ path }: { path: string }) {
  const route = STATIC_ROUTES.find((entry) => entry.path === path);
  const tool = toolByRoute(path);
  const metadata = route ?? (tool?.status === "live" ? tool.seo : undefined);
  if (!metadata) return null;

  const conversion = FORMAT_CONVERSION_LIST.find((entry) => "/" + entry.id === path);
  const wedding = WEDDING_PAGES.find((entry) => entry.path === path);
  const appName = tool?.seo.h1 ?? conversion?.h1 ?? wedding?.h1;
  const breadcrumbName = tool?.name ?? conversion?.name;
  const url = path === "/" ? SITE.url : SITE.url + path;
  const applicationId = url + "#application";
  const breadcrumbId = url + "#breadcrumb";
  const collection = path === "/tools" || path === "/alternatives" || path === "/workflows";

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
      "@type": "WebApplication",
      "@id": applicationId,
      url,
      name: appName,
      description: metadata.description,
      applicationCategory: "MultimediaApplication",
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
        { "@type": "ListItem", position: 2, name: "Tools", item: SITE.url + "/tools" },
        { "@type": "ListItem", position: 3, name: breadcrumbName, item: url },
      ],
    });
  }

  return <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }}
  />;
}

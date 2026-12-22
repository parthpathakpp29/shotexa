import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";

export default function UtilitiesLayout({ children }: LayoutProps<"/">) {
  return <><SiteHeader hidePrimary />{children}<SiteFooter /></>;
}

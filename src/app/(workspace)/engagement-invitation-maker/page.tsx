import { WeddingPage } from "@/components/wedding/wedding-page";
import { staticMetadata } from "@/config/routes";
import { WEDDING_PLANNING_PAGES } from "@/config/wedding-planning";

const path = "/engagement-invitation-maker";
export const metadata = staticMetadata(path);

export default function Page() {
  return <WeddingPage config={WEDDING_PLANNING_PAGES.find(page => page.path === path)!} />;
}

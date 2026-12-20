import { WeddingPage } from "@/components/wedding/wedding-page";
import { staticMetadata } from "@/config/routes";
import { WEDDING_PAGES } from "@/config/wedding";

const path = "/reception-invitation-maker";
export const metadata = staticMetadata(path);

export default function Page() {
  return <WeddingPage config={WEDDING_PAGES.find(page => page.path === path)!} />;
}

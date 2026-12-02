import { WeddingPage } from "@/components/wedding/wedding-page";
import { WEDDING_PAGES } from "@/config/wedding";
import { staticMetadata } from "@/config/routes";
export const metadata = staticMetadata("/wedding-invitation-maker");
export default function Page() { return <WeddingPage config={WEDDING_PAGES[0]} />; }


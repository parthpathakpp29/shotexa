import { StudioCollectionPage } from "@/components/design-studio/studio-pages";
import { STUDIO_COLLECTIONS } from "@/config/design-studio";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/christmas-card-maker");

export default function Page() {
  return <StudioCollectionPage collection={STUDIO_COLLECTIONS[0]} />;
}

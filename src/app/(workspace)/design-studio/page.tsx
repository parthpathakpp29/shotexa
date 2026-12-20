import { StudioHub } from "@/components/design-studio/studio-pages";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/design-studio");

export default function Page() {
  return <StudioHub />;
}

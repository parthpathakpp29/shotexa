import { ImageWorkspace } from "@/components/tools/utilities/image-workspace";
import { UtilityPage } from "@/components/tools/utilities/utility-page";
import { toolMetadata } from "@/config/routes";

export const metadata = toolMetadata("heic-to-jpg");

export default function Page() {
  return <UtilityPage tool="heic-to-jpg"><ImageWorkspace heic /></UtilityPage>;
}

import { ImageToPdf } from "@/components/tools/utilities/pdf-workspace";
import { UtilityPage } from "@/components/tools/utilities/utility-page";
import { toolMetadata } from "@/config/routes";

export const metadata = toolMetadata("jpg-to-pdf");

export default function Page() {
  return <UtilityPage tool="jpg-to-pdf"><ImageToPdf /></UtilityPage>;
}

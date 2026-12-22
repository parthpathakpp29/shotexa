import { PdfCompressor } from "@/components/tools/utilities/pdf-workspace";
import { UtilityPage } from "@/components/tools/utilities/utility-page";
import { toolMetadata } from "@/config/routes";

export const metadata = toolMetadata("compress-pdf");

export default function Page() {
  return <UtilityPage tool="compress-pdf"><PdfCompressor /></UtilityPage>;
}

import { QrGenerator } from "@/components/tools/utilities/qr-workspace";
import { UtilityPage } from "@/components/tools/utilities/utility-page";
import { toolMetadata } from "@/config/routes";

export const metadata = toolMetadata("qr-code-generator");

export default function Page() {
  return <UtilityPage tool="qr-code-generator"><QrGenerator /></UtilityPage>;
}

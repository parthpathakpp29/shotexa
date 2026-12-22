import { QrScanner } from "@/components/tools/utilities/qr-workspace";
import { UtilityPage } from "@/components/tools/utilities/utility-page";
import { toolMetadata } from "@/config/routes";

export const metadata = toolMetadata("qr-code-scanner");

export default function Page() {
  return <UtilityPage tool="qr-code-scanner"><QrScanner /></UtilityPage>;
}

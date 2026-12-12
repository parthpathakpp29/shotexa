import { PageStructuredData } from "@/components/site/page-structured-data";
import { ComparisonPage } from "@/components/alternatives/comparison-page";
import { CONVERTER_COMPARISONS } from "@/config/converter-comparisons";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/alternatives/freeconvert");
export default function Page() { return <><PageStructuredData path="/alternatives/freeconvert" /><ComparisonPage comparison={CONVERTER_COMPARISONS.freeconvert} /></>; }

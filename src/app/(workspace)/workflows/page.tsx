import { PageStructuredData } from "@/components/site/page-structured-data";
import { SiteFooter } from "@/components/site/site-footer";
import { WorkflowsApp } from "@/components/workflows/workflows-app";
import { WorkflowsExplainer } from "@/components/workflows/workflows-explainer";
import { staticMetadata } from "@/config/routes";

export const metadata = staticMetadata("/workflows");

export default function WorkflowsPage() {
  return <><PageStructuredData path="/workflows" /><WorkflowsApp explainer={<WorkflowsExplainer />} footer={<SiteFooter />} /></>;
}

import type { Metadata } from "next";
import { ContentPage } from "@/components/site/ContentPage";
import { FOR_FINANCIAL_PARTNERS_UR } from "@/lib/content/ur/site-pages";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/for-financial-partners", locale: "ur" });

export default function UrduForFinancialPartnersPage() {
  return <ContentPage page={FOR_FINANCIAL_PARTNERS_UR} locale="ur" />;
}

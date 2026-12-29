import type { Metadata } from "next";
import { ContentPage } from "@/components/site/ContentPage";
import { FOR_FINANCIAL_PARTNERS } from "@/lib/content/site-pages";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/for-financial-partners" });

export default function ForFinancialPartnersPage() {
  return <ContentPage page={FOR_FINANCIAL_PARTNERS} />;
}

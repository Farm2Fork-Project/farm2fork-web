import type { Metadata } from "next";
import { MarketplaceCatalogView } from "@/components/site/views/MarketplaceCatalogView";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/marketplace", locale: "ur" });

export default async function UrduMarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;
  return <MarketplaceCatalogView locale="ur" searchQuery={q} category={category} />;
}

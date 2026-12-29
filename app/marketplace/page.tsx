import type { Metadata } from "next";
import { MarketplaceCatalogView } from "@/components/site/views/MarketplaceCatalogView";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/marketplace" });

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q, category } = await searchParams;
  return <MarketplaceCatalogView searchQuery={q} category={category} />;
}

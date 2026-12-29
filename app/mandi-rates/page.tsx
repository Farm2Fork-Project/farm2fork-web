import type { Metadata } from "next";
import { MandiRatesView } from "@/components/site/views/MandiRatesView";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/mandi-rates" });

export default async function MandiRatesPage({
  searchParams,
}: {
  searchParams: Promise<{ market?: string }>;
}) {
  const { market } = await searchParams;
  return <MandiRatesView market={market} />;
}

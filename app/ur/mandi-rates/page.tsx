import type { Metadata } from "next";
import { MandiRatesView } from "@/components/site/views/MandiRatesView";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/mandi-rates", locale: "ur" });

export default async function UrduMandiRatesPage({
  searchParams,
}: {
  searchParams: Promise<{ market?: string }>;
}) {
  const { market } = await searchParams;
  return <MandiRatesView locale="ur" market={market} />;
}

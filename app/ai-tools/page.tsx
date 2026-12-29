import type { Metadata } from "next";
import { ContentPage } from "@/components/site/ContentPage";
import { AI_TOOLS } from "@/lib/content/site-pages";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/ai-tools" });

export default function AiToolsPage() {
  return <ContentPage page={AI_TOOLS} />;
}

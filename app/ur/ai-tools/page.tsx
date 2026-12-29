import type { Metadata } from "next";
import { ContentPage } from "@/components/site/ContentPage";
import { AI_TOOLS_UR } from "@/lib/content/ur/site-pages";
import { buildMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildMetadata({ path: "/ai-tools", locale: "ur" });

export default function UrduAiToolsPage() {
  return <ContentPage page={AI_TOOLS_UR} locale="ur" />;
}

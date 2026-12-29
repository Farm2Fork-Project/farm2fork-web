import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import { HomeSections } from "@/components/site/HomeSections";
import { RememberLocale } from "@/components/site/LanguageSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HOME_UR } from "@/lib/content/ur/home";
import { JsonLd, faqNode, organizationNode, webPageNode, websiteNode } from "@/lib/seo/jsonld";
import { buildMetadata } from "@/lib/seo/metadata";
import { pageFor } from "@/lib/seo/pages";

export const metadata: Metadata = buildMetadata({ path: "/", locale: "ur" });

/** The same landing page as "/", in Urdu. */
export default function Page() {
  const meta = pageFor("/", "ur");
  return (
    <>
      <RememberLocale locale="ur" />
      <HomeClient locale="ur" seoContent={<HomeSections locale="ur" />} footerContent={<SiteFooter locale="ur" />} />
      <JsonLd
        data={[
          organizationNode("ur"),
          websiteNode("ur"),
          webPageNode({ path: "/ur", name: HOME_UR.h1, description: meta.description, dateModified: meta.lastModified, locale: "ur" }),
          faqNode("/ur", HOME_UR.faqs ?? []),
        ]}
      />
    </>
  );
}

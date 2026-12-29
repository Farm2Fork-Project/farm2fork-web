import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import { HomeSections } from "@/components/site/HomeSections";
import { RememberLocale } from "@/components/site/LanguageSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HOME_UR } from "@/lib/content/ur/home";
import { JsonLd, faqNode, organizationNode, softwareApplicationNode, webPageNode, websiteNode } from "@/lib/seo/jsonld";
import { loadPublicProducts } from "@/lib/seo/live-catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { pageFor } from "@/lib/seo/pages";

export const revalidate = 300;
export const metadata: Metadata = buildMetadata({ path: "/", locale: "ur" });

/** The same landing page as "/", in Urdu. */
export default async function Page() {
  const meta = pageFor("/", "ur");
  const initialProducts = await loadPublicProducts({ limit: 4 });
  return (
    <>
      <RememberLocale locale="ur" />
      <HomeClient
        locale="ur"
        initialProducts={initialProducts}
        seoContent={<HomeSections locale="ur" />}
        footerContent={<SiteFooter locale="ur" />}
      />
      <JsonLd
        data={[
          organizationNode("ur"),
          websiteNode("ur"),
          softwareApplicationNode("ur"),
          webPageNode({ path: "/ur", name: HOME_UR.h1, description: meta.description, dateModified: meta.lastModified, locale: "ur" }),
          faqNode("/ur", HOME_UR.faqs ?? []),
        ]}
      />
    </>
  );
}

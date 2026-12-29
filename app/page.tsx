import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import { HomeSections } from "@/components/site/HomeSections";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HOME_FAQS } from "@/lib/content/faqs";
import { JsonLd, faqNode, organizationNode, softwareApplicationNode, webPageNode, websiteNode } from "@/lib/seo/jsonld";
import { loadPublicProducts } from "@/lib/seo/live-catalog";
import { buildMetadata } from "@/lib/seo/metadata";
import { HOME_PAGE } from "@/lib/seo/pages";

export const revalidate = 300;
export const metadata: Metadata = buildMetadata({ path: "/" });

/**
 * Server entry for "/". The page is interactive (auth overlays, the buyer
 * marketplace once signed in), so that part lives in HomeClient; this wrapper
 * adds the metadata, structured data and server-rendered content around it.
 */
export default async function Home() {
  const initialProducts = await loadPublicProducts({ limit: 4 });
  return (
    <>
      <HomeClient initialProducts={initialProducts} seoContent={<HomeSections />} footerContent={<SiteFooter />} />
      <JsonLd
        data={[
          organizationNode(),
          websiteNode(),
          softwareApplicationNode(),
          webPageNode({
            path: "/",
            name: HOME_PAGE.title,
            description: HOME_PAGE.description,
            dateModified: HOME_PAGE.lastModified,
          }),
          faqNode("/", HOME_FAQS),
        ]}
      />
    </>
  );
}

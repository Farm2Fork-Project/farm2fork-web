import type { MetadataRoute } from "next";
import { productPath } from "@/lib/products/slug.ts";
import { loadPublicProducts } from "@/lib/seo/live-catalog";
import { LOCALES, localePath } from "@/lib/seo/locale";
import { languageAlternates } from "@/lib/seo/metadata";
import { ALL_PAGES } from "@/lib/seo/pages";
import { CONTENT_REVIEWED, absoluteUrl } from "@/lib/seo/site";

export const revalidate = 3600;

function isoDate(value?: string): string {
  if (!value) return CONTENT_REVIEWED;
  const match = /^\d{4}-\d{2}-\d{2}/.exec(value);
  return match ? match[0] : CONTENT_REVIEWED;
}

/**
 * Every static/guide page is listed once per language with reciprocal hreflang
 * alternates (English, Urdu and x-default), followed by active public product
 * listings fetched from the backend API.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = LOCALES.flatMap((locale) =>
    ALL_PAGES.map((page) => ({
      url: absoluteUrl(localePath(page.path, locale)),
      lastModified: page.lastModified,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates: { languages: languageAlternates(page.path) },
    })),
  );

  const products = await loadPublicProducts({ limit: 100 });
  const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
    url: absoluteUrl(productPath(product)),
    lastModified: isoDate(product.createdAt),
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticEntries, ...productEntries];
}

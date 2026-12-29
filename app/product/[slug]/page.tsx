import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ProductPage } from "@/components/buyer/ProductPage";
import { productIdFromSlug, productPath } from "@/lib/products/slug.ts";
import { JsonLd, breadcrumbNode, organizationNode, websiteNode } from "@/lib/seo/jsonld";
import { loadPublicFarmerRating, loadPublicProductById } from "@/lib/seo/live-catalog";
import { SITE_NAME, absoluteUrl } from "@/lib/seo/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const id = productIdFromSlug(slug);
  const product = id ? await loadPublicProductById(id) : null;
  if (!product || product === "unavailable") {
    return { title: "Product", robots: { index: false, follow: true } };
  }

  const place = [product.farmer?.city, product.farmer?.province]
    .filter(Boolean)
    .join(", ");
  const from = product.farmer?.farmName
    ? ` from ${product.farmer.farmName}`
    : "";
  const title = `${product.name}${from}`;
  const description =
    product.description?.trim() ||
    `Buy ${product.name}${from}${place ? ` in ${place}` : ""} directly from the farm, with its origin recorded on a ledger you can check.`;
  const url = absoluteUrl(productPath(product));
  const image = product.images[0];

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: product.status === "active", follow: true },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      title: `${title} | ${SITE_NAME}`,
      description,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProductRoute({ params }: Params) {
  const { slug } = await params;
  const id = productIdFromSlug(slug);
  if (!id) notFound();

  const product = await loadPublicProductById(id);
  if (product === null) notFound();

  // Old or hand-typed words in the address: send people (and crawlers) to the
  // one current address for this product.
  if (product !== "unavailable") {
    const canonical = productPath(product);
    let current = slug;
    try {
      current = decodeURIComponent(slug);
    } catch {
      /* Compared as-is below. */
    }
    if (`/product/${current}` !== canonical) permanentRedirect(canonical);
  }

  const resolvedProduct = product !== "unavailable" ? product : undefined;
  const rating = resolvedProduct ? await loadPublicFarmerRating(resolvedProduct.farmerId) : null;
  const canonical = resolvedProduct ? productPath(resolvedProduct) : `/product/${slug}`;
  const canonicalUrl = absoluteUrl(canonical);
  const sellerAddress =
    resolvedProduct?.farmer && (resolvedProduct.farmer.city || resolvedProduct.farmer.province)
      ? {
          "@type": "PostalAddress",
          ...(resolvedProduct.farmer.city ? { addressLocality: resolvedProduct.farmer.city } : {}),
          ...(resolvedProduct.farmer.province ? { addressRegion: resolvedProduct.farmer.province } : {}),
          addressCountry: "PK",
        }
      : undefined;

  return (
    <>
      <ProductPage slug={slug} initialProduct={resolvedProduct} />
      {resolvedProduct ? (
        <JsonLd
          data={[
            organizationNode(),
            websiteNode(),
            breadcrumbNode(canonical, [
              { name: "Home", path: "/" },
              { name: "Marketplace", path: "/marketplace" },
              { name: resolvedProduct.name, path: canonical },
            ]),
            {
              "@type": "Product",
              "@id": `${canonicalUrl}#product`,
              name: resolvedProduct.name,
              description: resolvedProduct.description || undefined,
              image: resolvedProduct.images.length > 0 ? resolvedProduct.images : undefined,
              sku: resolvedProduct.id,
              category: resolvedProduct.category,
              url: canonicalUrl,
              itemCondition: "https://schema.org/NewCondition",
              ...(resolvedProduct.farmer?.farmName
                ? { brand: { "@type": "Brand", name: resolvedProduct.farmer.farmName } }
                : {}),
              ...(rating
                ? {
                    aggregateRating: {
                      "@type": "AggregateRating",
                      ratingValue: rating.average,
                      reviewCount: rating.count,
                      bestRating: 5,
                      worstRating: 1,
                    },
                  }
                : {}),
              offers: {
                "@type": "Offer",
                price: resolvedProduct.price,
                priceCurrency: "PKR",
                url: canonicalUrl,
                availability:
                  resolvedProduct.status === "active" && resolvedProduct.quantity > 0
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
                areaServed: { "@type": "Country", name: "Pakistan" },
                seller: resolvedProduct.farmer?.farmName
                  ? {
                      "@type": "Organization",
                      name: resolvedProduct.farmer.farmName,
                      ...(sellerAddress ? { address: sellerAddress } : {}),
                    }
                  : undefined,
              },
            },
          ]}
        />
      ) : null}
    </>
  );
}

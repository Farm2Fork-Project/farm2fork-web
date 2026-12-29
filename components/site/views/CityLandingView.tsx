import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqList } from "@/components/site/FaqList";
import { PageShell } from "@/components/site/PageShell";
import { CITIES, cityPath, getCity } from "@/lib/content/cities";
import { formatPkr } from "@/lib/format";
import { productPath } from "@/lib/products/slug.ts";
import { breadcrumbNode, faqNode, itemListNode, webPageNode } from "@/lib/seo/jsonld";
import { loadPublicProducts } from "@/lib/seo/live-catalog";
import { type Locale, localePath } from "@/lib/seo/locale";
import { pageFor } from "@/lib/seo/pages";
import { UI } from "@/lib/seo/ui";

export async function CityLandingView({ slug, locale = "en" }: { slug: string; locale?: Locale }) {
  const city = getCity(slug);
  if (!city) notFound();

  const ui = UI[locale];
  const ur = locale === "ur";
  const registryPath = cityPath(city.slug);
  const urlPath = localePath(registryPath, locale);
  const meta = pageFor(registryPath, locale);
  const allProducts = await loadPublicProducts({ limit: 48 });

  const localProducts = allProducts.filter((product) => {
    const place = `${product.farmer?.city ?? ""} ${product.farmer?.province ?? ""}`.toLowerCase();
    return city.searchMatch.some((token) => place.includes(token));
  });
  const displayProducts = (localProducts.length > 0 ? localProducts : allProducts).slice(0, 8);
  const usingFallback = localProducts.length === 0 && displayProducts.length > 0;
  const faqs = ur ? city.faqsUr : city.faqsEn;

  const crumbs = [
    { name: ui.home, path: localePath("/", locale) },
    { name: ur ? "مارکیٹ پلیس" : "Marketplace", path: localePath("/marketplace", locale) },
    { name: ur ? city.nameUr : city.nameEn, path: urlPath },
  ];

  const siblings = CITIES.filter((other) => other.slug !== city.slug);

  return (
    <PageShell
      locale={locale}
      path={registryPath}
      jsonLd={[
        webPageNode({
          path: urlPath,
          name: meta.title,
          description: meta.description,
          dateModified: meta.lastModified,
          breadcrumb: true,
          locale,
        }),
        breadcrumbNode(urlPath, crumbs),
        faqNode(urlPath, faqs),
        ...(displayProducts.length > 0
          ? [itemListNode(urlPath, displayProducts.map((p) => ({ name: p.name, path: productPath(p) })))]
          : []),
      ]}
    >
      <article className="site-page">
        <header className="site-page-header">
          <Breadcrumbs crumbs={crumbs} locale={locale} />
          <p className="site-eyebrow">{ur ? city.provinceUr : city.provinceEn}</p>
          <h1>{ur ? city.h1Ur : city.h1En}</h1>
          <p className="site-lead">{ur ? city.leadUr : city.leadEn}</p>
        </header>

        <div className="site-body">
          <div className="site-content">
            <section className="site-section" aria-labelledby="city-listings-heading">
              <h2 id="city-listings-heading">
                {ur
                  ? `${city.nameUr} کے لیے دستیاب پیداوار`
                  : `Fresh listings for ${city.nameEn}`}
              </h2>
              {usingFallback ? (
                <p>
                  {ur
                    ? `اس وقت ${city.nameUr} سے براہِ راست لسٹنگز محدود ہیں۔ نیچے پاکستان بھر کے رجسٹرڈ فارموں کی فعال لسٹنگز دکھائی گئی ہیں۔`
                    : `Direct listings tagged specifically to ${city.nameEn} are still ramping up in the pilot. Below are active listings currently open across Pakistan.`}
                </p>
              ) : null}
              {displayProducts.length > 0 ? (
                <ul className="site-catalog-grid">
                  {displayProducts.map((product) => {
                    const href = productPath(product);
                    const place = [product.farmer?.city, product.farmer?.province].filter(Boolean).join(", ");
                    return (
                      <li key={product.id} className="site-catalog-card">
                        <div className="site-catalog-card-body">
                          <h3>
                            <Link href={href}>{product.name}</Link>
                          </h3>
                          {place || product.farmer?.farmName ? (
                            <p className="site-catalog-farm">
                              {[product.farmer?.farmName, place].filter(Boolean).join(" · ")}
                            </p>
                          ) : null}
                          <p className="site-catalog-price">
                            {formatPkr(product.price)} / {product.unit}
                          </p>
                          <div className="site-catalog-actions">
                            <Link href={href} className="site-button">
                              {ur ? "تفصیل دیکھیں" : "View listing"}
                            </Link>
                            <Link href={`/trace/${product.id}`} className="site-link-quiet">
                              {ur ? "QR ٹریس" : "Trace origin"}
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="site-callout">
                  <p>
                    {ur
                      ? "Farm2Fork پائلٹ مرحلے میں ہے۔ خریدنے یا اپنی پیداوار لسٹ کرنے کے لیے مفت اکاؤنٹ بنائیں یا منڈی ریٹ دیکھیں۔"
                      : "Farm2Fork is currently in pilot. Create a free account to list your farm's harvest or place orders when local farms go live."}
                  </p>
                </div>
              )}
            </section>

            <section className="site-section" aria-labelledby="city-mandi-heading">
              <h2 id="city-mandi-heading">
                {ur ? `${city.nameUr} کی سبزی منڈی کا حوالہ` : `${city.nameEn} wholesale mandi reference`}
              </h2>
              <p>
                <strong>{ur ? city.mandiUr : city.mandiEn}:</strong>{" "}
                {ur ? city.mandiNotesUr : city.mandiNotesEn}{" "}
                <a href={city.mandiUrl} rel="noopener noreferrer" target="_blank">
                  {ur ? "سرکاری پورٹل کھولیں" : "Official portal"}
                </a>{" "}
                ·{" "}
                <Link href={localePath("/mandi-rates", locale)}>
                  {ur ? "منڈی ریٹ صفحہ" : "Compare mandi rates"}
                </Link>
              </p>
            </section>

            <section className="site-section" aria-labelledby="city-seasonal-heading">
              <h2 id="city-seasonal-heading">
                {ur ? `${city.nameUr} کی موسمی پیداوار` : `What is commonly in season near ${city.nameEn}`}
              </h2>
              <ul>
                {(ur ? city.seasonalUr : city.seasonalEn).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p>
                <Link href={localePath("/guides/seasonal-fruits-vegetables-pakistan-calendar", locale)}>
                  {ur ? "پاکستان کا مکمل موسمی کیلنڈر دیکھیں" : "Read the full monthly seasonal calendar for Pakistan"}
                </Link>
              </p>
            </section>

            <section id="questions" className="site-section" aria-labelledby="questions-heading">
              <h2 id="questions-heading">{ui.commonQuestions}</h2>
              <FaqList faqs={faqs} />
            </section>
          </div>
        </div>

        <nav className="site-related" aria-label={ur ? "دوسرے شہر" : "Explore other cities"}>
          <h2>{ur ? "دوسرے شہر اور صفحات" : "Explore other cities"}</h2>
          <ul>
            {siblings.map((other) => (
              <li key={other.slug}>
                <Link href={localePath(cityPath(other.slug), locale)}>
                  {ur ? other.metaTitleUr : other.metaTitleEn}
                </Link>
                <span>{ur ? other.metaDescriptionUr : other.metaDescriptionEn}</span>
              </li>
            ))}
          </ul>
        </nav>
      </article>
    </PageShell>
  );
}

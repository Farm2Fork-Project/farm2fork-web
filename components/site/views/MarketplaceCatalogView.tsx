import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PageShell } from "@/components/site/PageShell";
import { CITIES, cityPath } from "@/lib/content/cities";
import { formatPkr } from "@/lib/format";
import { productPath } from "@/lib/products/slug.ts";
import { breadcrumbNode, itemListNode, webPageNode } from "@/lib/seo/jsonld";
import { loadPublicProducts } from "@/lib/seo/live-catalog";
import { type Locale, localePath } from "@/lib/seo/locale";
import { pageFor } from "@/lib/seo/pages";
import { UI } from "@/lib/seo/ui";

const PATH = "/marketplace";
const CATEGORIES = [
  { value: "", en: "All produce", ur: "تمام پیداوار" },
  { value: "vegetables", en: "Vegetables", ur: "سبزیاں" },
  { value: "fruits", en: "Fruits", ur: "پھل" },
  { value: "grains", en: "Grains", ur: "اناج" },
  { value: "dairy", en: "Dairy", ur: "ڈیری" },
] as const;

type Props = {
  locale?: Locale;
  searchQuery?: string;
  category?: string;
};

export async function MarketplaceCatalogView({ locale = "en", searchQuery, category }: Props) {
  const ui = UI[locale];
  const ur = locale === "ur";
  const meta = pageFor(PATH, locale);
  const urlPath = localePath(PATH, locale);
  const cleanSearch = searchQuery?.trim() || undefined;
  const cleanCategory = category?.trim().toLowerCase() || undefined;

  const products = await loadPublicProducts({
    limit: 48,
    search: cleanSearch,
    category: cleanCategory,
  });

  const crumbs = [
    { name: ui.home, path: localePath("/", locale) },
    { name: meta.navLabel, path: urlPath },
  ];

  const jsonLd = [
    webPageNode({
      path: urlPath,
      name: meta.title,
      description: meta.description,
      type: "CollectionPage",
      dateModified: meta.lastModified,
      breadcrumb: true,
      locale,
    }),
    breadcrumbNode(urlPath, crumbs),
    ...(products.length > 0
      ? [itemListNode(urlPath, products.map((product) => ({ name: product.name, path: productPath(product) })))]
      : []),
  ];

  return (
    <PageShell locale={locale} path={PATH} jsonLd={jsonLd}>
      <article className="site-page">
        <header className="site-page-header">
          <Breadcrumbs crumbs={crumbs} locale={locale} />
          <p className="site-eyebrow">{ur ? "براہِ راست منڈی" : "Direct Marketplace"}</p>
          <h1>
            {ur
              ? "پاکستان کے فارموں سے براہِ راست تازہ پیداوار"
              : "Fresh produce marketplace: direct from Pakistani farms"}
          </h1>
          <p className="site-lead">
            {ur
              ? "کسانوں کی فعال لسٹنگز دیکھیں، فی اکائی قیمت اور معیار کا گریڈ جانیں، اور ہر آرڈر کا QR کوڈ سے سراغ لگائیں۔"
              : "Browse active farm listings across Pakistan without creating an account. Compare farm-gate prices in PKR, quality grades and locations, and trace every batch by QR code."}
          </p>
        </header>

        <section className="site-catalog-controls" aria-label={ur ? "تلاش اور فلٹر" : "Search and filter"}>
          <form method="GET" action={urlPath} className="site-catalog-search">
            {cleanCategory ? <input type="hidden" name="category" value={cleanCategory} /> : null}
            <label htmlFor="catalog-q" className="sr-only">
              {ur ? "پیداوار تلاش کریں" : "Search produce"}
            </label>
            <input
              id="catalog-q"
              type="search"
              name="q"
              defaultValue={cleanSearch ?? ""}
              placeholder={ur ? "ٹماٹر، آم، آلو تلاش کریں…" : "Search tomatoes, mangoes, wheat…"}
            />
            <button type="submit" className="site-button">
              {ur ? "تلاش کریں" : "Search"}
            </button>
          </form>

          <nav className="site-catalog-filters" aria-label={ur ? "اقسام" : "Categories"}>
            {CATEGORIES.map((item) => {
              const active = (cleanCategory ?? "") === item.value;
              const href = item.value
                ? `${urlPath}?category=${encodeURIComponent(item.value)}${cleanSearch ? `&q=${encodeURIComponent(cleanSearch)}` : ""}`
                : cleanSearch
                  ? `${urlPath}?q=${encodeURIComponent(cleanSearch)}`
                  : urlPath;
              return (
                <Link
                  key={item.value || "all"}
                  href={href}
                  className={active ? "site-filter-pill site-filter-pill-active" : "site-filter-pill"}
                >
                  {ur ? item.ur : item.en}
                </Link>
              );
            })}
          </nav>
          <nav className="site-catalog-filters" aria-label={ur ? "شہر" : "Cities"}>
            {CITIES.map((city) => (
              <Link key={city.slug} href={localePath(cityPath(city.slug), locale)} className="site-filter-pill">
                {ur ? city.nameUr : city.nameEn}
              </Link>
            ))}
          </nav>
        </section>

        {products.length > 0 ? (
          <ul className="site-catalog-grid">
            {products.map((product) => {
              const place = [product.farmer?.city, product.farmer?.province].filter(Boolean).join(", ");
              const farmLine = [product.farmer?.farmName, place].filter(Boolean).join(" · ");
              const href = productPath(product);
              return (
                <li key={product.id} className="site-catalog-card">
                  <Link href={href} className="site-catalog-media">
                    {product.images[0] ? (
                      // External listing photos served from farmer uploads / Cloudinary.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.images[0]} alt={product.name} loading="lazy" />
                    ) : (
                      <span className="site-catalog-placeholder">
                        {ur ? "تصویر دستیاب نہیں" : "Photo unavailable"}
                      </span>
                    )}
                    {product.qualityGrade ? (
                      <span className="site-catalog-grade">
                        {ur ? `گریڈ ${product.qualityGrade}` : `Grade ${product.qualityGrade}`}
                      </span>
                    ) : null}
                  </Link>
                  <div className="site-catalog-card-body">
                    <h2>
                      <Link href={href}>{product.name}</Link>
                    </h2>
                    {farmLine ? <p className="site-catalog-farm">{farmLine}</p> : null}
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
          <section className="site-catalog-empty">
            <h2>
              {cleanSearch || cleanCategory
                ? ur
                  ? "اس فلٹر کے مطابق کوئی فعال لسٹنگ نہیں ملی"
                  : "No active listings matched your filter"
                : ur
                  ? "نئی لسٹنگز جلد شامل کی جا رہی ہیں"
                  : "Fresh listings are published directly by registered farms"}
            </h2>
            <p>
              {ur
                ? "Farm2Fork فی الحال پائلٹ مرحلے میں ہے۔ خریدنے یا اپنی فصل لسٹ کرنے کے لیے مفت اکاؤنٹ بنائیں، یا سرکاری منڈی ریٹ اور گائیڈز دیکھیں۔"
                : "Farm2Fork is currently in pilot. Create a free account to place orders or list your harvest, or explore today's official mandi rate references and buying guides."}
            </p>
            <div className="site-cta-actions">
              <Link className="site-button" href="/signup">
                {ui.getStarted}
              </Link>
              <Link className="site-button site-button-quiet" href={localePath("/mandi-rates", locale)}>
                {ur ? "منڈی ریٹ دیکھیں" : "Check mandi rates"}
              </Link>
              <Link className="site-button site-button-quiet" href={localePath("/guides", locale)}>
                {ur ? "گائیڈز پڑھیں" : "Read guides"}
              </Link>
            </div>
        </section>
        )}

        <section className="site-cta" aria-labelledby="catalog-cta-heading">
          <div>
            <h2 id="catalog-cta-heading">
              {ur ? "اپنے فارم کی پیداوار براہِ راست فروخت کریں" : "Want to list your harvest directly?"}
            </h2>
            <p>
              {ur
                ? "کسان اپنی قیمت خود طے کرتے ہیں اور ہر آرڈر کا ریکارڈ محفوظ رہتا ہے۔"
                : "Set your own price per unit, accept direct orders from verified buyers and build a traceable farm record."}
            </p>
          </div>
          <div className="site-cta-actions">
            <Link className="site-button" href="/signup/farmer">
              {ur ? "کسان اکاؤنٹ بنائیں" : "Sell as a farmer"}
            </Link>
            <Link className="site-button site-button-quiet" href={localePath("/for-farmers", locale)}>
              {ur ? "مزید جانیں" : "Learn more"}
            </Link>
          </div>
        </section>
      </article>
    </PageShell>
  );
}

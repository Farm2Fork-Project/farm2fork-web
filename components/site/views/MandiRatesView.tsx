import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqList } from "@/components/site/FaqList";
import { PageShell } from "@/components/site/PageShell";
import { formatDate } from "@/components/site/format";
import type { Faq } from "@/lib/content/types";
import { CITIES, cityPath } from "@/lib/content/cities";
import { formatPkr } from "@/lib/format";
import { breadcrumbNode, faqNode, webPageNode } from "@/lib/seo/jsonld";
import { loadPublicMandiRates, loadPublicMarkets } from "@/lib/seo/live-catalog";
import { type Locale, localePath } from "@/lib/seo/locale";
import { pageFor } from "@/lib/seo/pages";
import { UI } from "@/lib/seo/ui";

const PATH = "/mandi-rates";

const OFFICIAL_MANDIS = [
  {
    cityEn: "Lahore (Badami Bagh)",
    cityUr: "لاہور (بادامی باغ)",
    authorityEn: "AMIS Punjab & Market Committee Lahore",
    authorityUr: "AMIS پنجاب اور مارکیٹ کمیٹی لاہور",
    url: "https://www.amis.pk/",
    notesEn: "Daily wholesale min, max and Fair Quality Price (FQP) sheets per 40 kg (maund) or 100 kg.",
    notesUr: "فی 40 کلوگرام (من) یا 100 کلوگرام روزانہ تھوک کم از کم، زیادہ سے زیادہ اور معیاری قیمت (FQP)۔",
  },
  {
    cityEn: "Islamabad / Rawalpindi",
    cityUr: "اسلام آباد / راولپنڈی",
    authorityEn: "AMIS Punjab (Rawalpindi) & ICT Market Committee",
    authorityUr: "AMIS پنجاب (راولپنڈی) اور آئی سی ٹی مارکیٹ کمیٹی",
    url: "https://www.amis.pk/",
    notesEn: "Reference wholesale lists for twin-city vegetable and fruit markets.",
    notesUr: "جڑواں شہروں کی سبزی اور پھل منڈیوں کے لیے سرکاری تھوک قیمت کی فہرستیں۔",
  },
  {
    cityEn: "Multan",
    cityUr: "ملتان",
    authorityEn: "AMIS Punjab (Multan Division)",
    authorityUr: "AMIS پنجاب (ملتان ڈویژن)",
    url: "https://www.amis.pk/",
    notesEn: "Major southern Punjab hub for mangoes, onions, cotton-belt crops and seasonal vegetables.",
    notesUr: "آم، پیاز اور موسمی سبزیوں کے لیے جنوبی پنجاب کا اہم تھوک مرکز۔",
  },
  {
    cityEn: "Faisalabad",
    cityUr: "فیصل آباد",
    authorityEn: "AMIS Punjab (Faisalabad Division)",
    authorityUr: "AMIS پنجاب (فیصل آباد ڈویژن)",
    url: "https://www.amis.pk/",
    notesEn: "Central Punjab reference rates for potatoes, tomatoes, citrus and staple grains.",
    notesUr: "آلو، ٹماٹر، ترشاوہ پھلوں اور بنیادی اناج کے لیے وسطی پنجاب کے ریٹ۔",
  },
  {
    cityEn: "Karachi (Super Highway Sabzi Mandi)",
    cityUr: "کراچی (سپر ہائی وے سبزی منڈی)",
    authorityEn: "Bureau of Supply & Prices, Government of Sindh",
    authorityUr: "بیورو آف سپلائی اینڈ پرائسز، حکومتِ سندھ",
    url: "https://agri.sindh.gov.pk/",
    notesEn: "Sindh's largest fresh produce market setting coastal and inter-provincial benchmark prices.",
    notesUr: "سندھ کی سب سے بڑی تازہ پیداوار منڈی جو صوبائی اور قومی ریٹ کی سمت طے کرتی ہے۔",
  },
] as const;

const FAQS_EN: Faq[] = [
  {
    q: "Where do today's official sabzi mandi rates in Lahore and Punjab come from?",
    a: "Official wholesale and retail rates for Lahore, Rawalpindi, Multan, Faisalabad and other Punjab districts are published by the Agriculture Marketing Information Service (AMIS Punjab) and local Market Committees at amis.pk. Farm2Fork surfaces verified rate sheets as a price benchmark rather than setting prices for farmers.",
  },
  {
    q: "What does FQP mean on a Pakistani mandi rate list?",
    a: "FQP stands for Fair Quality Price (also called modal price). It is the most common wholesale trading price for average, saleable quality produce on that day—more representative than the extreme minimum or maximum prices on the sheet.",
  },
  {
    q: "Why are direct farm-gate prices different from sabzi mandi retail rates?",
    a: "A sabzi mandi retail price includes farm-gate cost, harvesting, packing, loading, transport, arhti commission, market committee fees, spoilage and retailer margin. Buying directly from a farm removes several intermediary markups, though transport distance still affects the delivered total.",
  },
  {
    q: "How does Farm2Fork use mandi rates for farmers?",
    a: "Verified rate lists give farmers a clear market benchmark before listing crops. Farm2Fork's AI price advisor compares crop type and grade against market trends to suggest a fair range, while the farmer always chooses the final listed price.",
  },
];

const FAQS_UR: Faq[] = [
  {
    q: "لاہور اور پنجاب کے سرکاری سبزی منڈی ریٹ کہاں سے آتے ہیں؟",
    a: "لاہور، راولپنڈی، ملتان، فیصل آباد اور پنجاب کے دیگر اضلاع کے سرکاری تھوک اور ریٹیل ریٹ ایگریکلچر مارکیٹنگ انفارمیشن سروس (AMIS پنجاب) اور مقامی مارکیٹ کمیٹیاں amis.pk پر شائع کرتی ہیں۔ Farm2Fork ان فہرستوں کو قیمت طے کرنے کے لیے نہیں بلکہ شفاف موازنے کے لیے استعمال کرتا ہے۔",
  },
  {
    q: "پاکستانی منڈی ریٹ لسٹ میں FQP کا کیا مطلب ہے؟",
    a: "FQP سے مراد فیئر کوالٹی پرائس (معیاری قیمت) ہے۔ یہ اس دن اوسط اور فروخت کے قابل پیداوار کی سب سے عام تھوک قیمت ہوتی ہے، جو انتہائی کم یا زیادہ نرخ کے مقابلے میں بہتر معیار دیتی ہے۔",
  },
  {
    q: "براہِ راست فارم گیٹ قیمت اور سبزی منڈی کے ریٹیل ریٹ میں فرق کیوں ہوتا ہے؟",
    a: "ریٹیل قیمت میں فارم گیٹ قیمت کے ساتھ پیکنگ، لوڈنگ، ٹرانسپورٹ، آڑھتی کمیشن، منڈی فیس، خراب ہونے کا نقصان اور دکاندار کا منافع شامل ہوتا ہے۔ براہِ راست خریداری کئی درمیانی مراحل کم کر دیتی ہے، تاہم ڈیلیوری کے فاصلے کا خرچ لاگو رہتا ہے۔",
  },
  {
    q: "Farm2Fork کسانوں کے لیے منڈی ریٹ کیسے استعمال کرتا ہے؟",
    a: "تصدیق شدہ ریٹ لسٹیں کسانوں کو فصل لسٹ کرنے سے پہلے واضح مارکیٹ اشارہ دیتی ہیں۔ Farm2Fork کا AI پرائس ایڈوائزر فصل اور گریڈ کی بنیاد پر مناسب حد تجویز کرتا ہے، لیکن حتمی قیمت ہمیشہ کسان خود طے کرتا ہے۔",
  },
];

export async function MandiRatesView({ locale = "en", market }: { locale?: Locale; market?: string }) {
  const ui = UI[locale];
  const ur = locale === "ur";
  const meta = pageFor(PATH, locale);
  const urlPath = localePath(PATH, locale);
  const faqs = ur ? FAQS_UR : FAQS_EN;

  const [markets, latest] = await Promise.all([loadPublicMarkets(), loadPublicMandiRates(market)]);

  const crumbs = [
    { name: ui.home, path: localePath("/", locale) },
    { name: meta.navLabel, path: urlPath },
  ];

  return (
    <PageShell
      locale={locale}
      path={PATH}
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
      ]}
    >
      <article className="site-page">
        <header className="site-page-header">
          <Breadcrumbs crumbs={crumbs} locale={locale} />
          <p className="site-eyebrow">{ur ? "منڈی کے ریٹ اور موازنہ" : "Market Benchmarks"}</p>
          <h1>
            {ur
              ? "پاکستان میں آج کے سبزی منڈی ریٹ اور فارم گیٹ رہنمائی"
              : "Sabzi mandi rates in Pakistan: official benchmarks & direct farm pricing"}
          </h1>
          <p className="site-lead">
            {ur
              ? "لاہور، راولپنڈی، اسلام آباد، ملتان، فیصل آباد اور کراچی کی سرکاری تھوک منڈی فہرستوں کو سمجھیں اور Farm2Fork پر براہِ راست فارم قیمتوں سے موازنہ کریں۔"
              : "Compare official wholesale sabzi mandi price references for Lahore, Islamabad, Karachi and major Punjab markets with direct farm-gate listings on Farm2Fork."}
          </p>
        </header>

        <div className="site-body">
          <div className="site-content">
            {latest && latest.entries.length > 0 ? (
              <section className="site-section" aria-labelledby="live-rates-heading">
                <h2 id="live-rates-heading">
                  {ur
                    ? `شائع شدہ ریٹ لسٹ: ${latest.market}`
                    : `Published rate sheet: ${latest.market}`}
                </h2>
                <p>
                  {ur ? "کاروباری تاریخ:" : "Trading date:"}{" "}
                  <time dateTime={latest.tradingDate}>{formatDate(latest.tradingDate, locale)}</time> ·{" "}
                  <a href={latest.sourceUrl} rel="noopener noreferrer" target="_blank">
                    {latest.source}
                  </a>
                </p>
                {markets.length > 1 ? (
                  <nav className="site-catalog-filters" aria-label={ur ? "منڈیاں" : "Markets"}>
                    {markets.map((name) => (
                      <Link
                        key={name}
                        href={`${urlPath}?market=${encodeURIComponent(name)}`}
                        className={name === latest.market ? "site-filter-pill site-filter-pill-active" : "site-filter-pill"}
                      >
                        {name}
                      </Link>
                    ))}
                  </nav>
                ) : null}
                <div className="site-table-wrap">
                  <table>
                    <caption>
                      {ur ? `${latest.market} منڈی کے تھوک ریٹ (روپے)` : `${latest.market} wholesale mandi rates (PKR)`}
                    </caption>
                    <thead>
                      <tr>
                        <th>{ur ? "جنس" : "Commodity"}</th>
                        <th>{ur ? "اکائی" : "Unit"}</th>
                        <th>{ur ? "کم از کم" : "Min"}</th>
                        <th>{ur ? "زیادہ سے زیادہ" : "Max"}</th>
                        <th>{ur ? "معیاری (FQP)" : "FQP"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {latest.entries.map((entry) => (
                        <tr key={`${entry.commodity}-${entry.unit}`}>
                          <td>{entry.commodity}</td>
                          <td>{entry.unit}</td>
                          <td>{formatPkr(entry.minPrice)}</td>
                          <td>{formatPkr(entry.maxPrice)}</td>
                          <td>{entry.fairPrice ? formatPkr(entry.fairPrice) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ) : (
              <section className="site-section" aria-labelledby="pilot-rates-heading">
                <div className="site-callout">
                  <h2 id="pilot-rates-heading">
                    {ur ? "پائلٹ ریٹ لسٹ تک رسائی" : "Official daily sheets in the portal"}
                  </h2>
                  <p>
                    {ur
                      ? "تصدیق شدہ CSV منڈی ریٹ لسٹیں فی الحال رجسٹرڈ کسانوں، خریداروں اور شراکت داروں کو پورٹل کے اندر نظر آتی ہیں۔ نیچے تمام بڑے شہروں کے سرکاری ذرائع موجود ہیں جن سے آپ آج کے تازہ ریٹ براہِ راست دیکھ سکتے ہیں۔"
                      : "Verified CSV rate sheets uploaded by Farm2Fork admins are currently displayed inside the signed-in farmer and buyer portals. Use the official government market committee links below to check today's published sheets directly."}
                  </p>
                </div>
              </section>
            )}

            <section className="site-section" aria-labelledby="official-directory-heading">
              <h2 id="official-directory-heading">
                {ur ? "پاکستان کی بڑی سبزی منڈیوں کے سرکاری ذرائع" : "Official sources for major Pakistani sabzi mandis"}
              </h2>
              <div className="site-catalog-filters" aria-label={ur ? "شہر" : "Cities"}>
                {CITIES.map((city) => (
                  <Link key={city.slug} href={localePath(cityPath(city.slug), locale)} className="site-filter-pill">
                    {ur ? city.nameUr : city.nameEn}
                  </Link>
                ))}
              </div>
              <div className="site-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>{ur ? "شہر / منڈی" : "City / Market"}</th>
                      <th>{ur ? "سرکاری ادارہ" : "Official source"}</th>
                      <th>{ur ? "تفصیل" : "What it covers"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {OFFICIAL_MANDIS.map((item) => (
                      <tr key={item.cityEn}>
                        <td>{ur ? item.cityUr : item.cityEn}</td>
                        <td>
                          <a href={item.url} rel="noopener noreferrer" target="_blank">
                            {ur ? item.authorityUr : item.authorityEn}
                          </a>
                        </td>
                        <td>{ur ? item.notesUr : item.notesEn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="site-section" aria-labelledby="pricing-layers-heading">
              <h2 id="pricing-layers-heading">
                {ur ? "فارم گیٹ، تھوک اور ریٹیل قیمت کا فرق" : "Farm-gate price vs wholesale FQP vs retail price"}
              </h2>
              <ul>
                <li>
                  {ur
                    ? "**فارم گیٹ قیمت:** وہ رقم جو کسان کو کھیت پر ملتی ہے، ٹرانسپورٹ اور منڈی کمیشن سے پہلے۔"
                    : "**Farm-gate price:** what the farmer receives at the farm before transport, packing and commission charges."}
                </li>
                <li>
                  {ur
                    ? "**تھوک FQP (معیاری قیمت):** سرکاری منڈی ریٹ لسٹ پر اوسط معیار کی پیداوار کی سب سے عام نیلامی قیمت۔"
                    : "**Wholesale FQP (Fair Quality Price):** the modal wholesale price published by market committees for average saleable quality."}
                </li>
                <li>
                  {ur
                    ? "**ریٹیل قیمت:** وہ قیمت جو صارف دکان یا ریڑھی پر دیتا ہے، جس میں کرایہ، منافع، آڑھتی کمیشن اور ضیاع کا نقصان شامل ہوتا ہے۔"
                    : "**Retail price:** what households pay after transport, arhti commission, market fees, spoilage and retail margin."}
                </li>
              </ul>
              <p>
                {ur ? (
                  <>
                    مزید تفصیل کے لیے پڑھیں:{" "}
                    <Link href="/ur/guides/middlemen-in-pakistan-produce-supply-chain">
                      پاکستان کی سپلائی چین میں آڑھتی اور درمیانی واسطے
                    </Link>{" "}
                    اور{" "}
                    <Link href="/ur/guides/direct-farm-vs-sabzi-mandi-supermarket-pakistan">
                      براہِ راست فارم، سبزی منڈی اور سپر مارکیٹ کا موازنہ
                    </Link>
                    ۔
                  </>
                ) : (
                  <>
                    Read more in{" "}
                    <Link href="/guides/middlemen-in-pakistan-produce-supply-chain">
                      middlemen in Pakistan&apos;s produce supply chain
                    </Link>{" "}
                    and{" "}
                    <Link href="/guides/direct-farm-vs-sabzi-mandi-supermarket-pakistan">
                      buying directly from a farm vs sabzi mandi vs supermarket
                    </Link>
                    .
                  </>
                )}
              </p>
            </section>

            <section id="questions" className="site-section" aria-labelledby="questions-heading">
              <h2 id="questions-heading">{ui.commonQuestions}</h2>
              <FaqList faqs={faqs} />
            </section>
          </div>
        </div>

        <section className="site-cta" aria-labelledby="rates-cta-heading">
          <div>
            <h2 id="rates-cta-heading">
              {ur ? "آج کی فارم گیٹ قیمتیں خود دیکھیں" : "Compare direct farm-gate listings now"}
            </h2>
            <p>
              {ur
                ? "بغیر کسی پوشیدہ منڈی کمیشن کے کسانوں کی براہِ راست قیمتیں اور گریڈ دیکھیں۔"
                : "Browse active produce listings with transparent PKR pricing, quality grades and QR origin tracking."}
            </p>
          </div>
          <div className="site-cta-actions">
            <Link className="site-button" href={localePath("/marketplace", locale)}>
              {ur ? "مارکیٹ پلیس دیکھیں" : "Browse marketplace"}
            </Link>
            <Link className="site-button site-button-quiet" href={localePath("/ai-tools", locale)}>
              {ur ? "AI قیمت مشیر" : "AI price advisor"}
            </Link>
          </div>
        </section>
      </article>
    </PageShell>
  );
}

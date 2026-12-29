import type { Faq } from "./types";

export type CitySlug = "lahore" | "islamabad" | "karachi";

export type CityPageData = {
  slug: CitySlug;
  nameEn: string;
  nameUr: string;
  provinceEn: string;
  provinceUr: string;
  metaTitleEn: string;
  metaDescriptionEn: string;
  navLabelEn: string;
  metaTitleUr: string;
  metaDescriptionUr: string;
  navLabelUr: string;
  h1En: string;
  h1Ur: string;
  leadEn: string;
  leadUr: string;
  mandiEn: string;
  mandiUr: string;
  mandiUrl: string;
  mandiNotesEn: string;
  mandiNotesUr: string;
  seasonalEn: string[];
  seasonalUr: string[];
  faqsEn: Faq[];
  faqsUr: Faq[];
  searchMatch: string[];
};

export const CITIES: CityPageData[] = [
  {
    slug: "lahore",
    nameEn: "Lahore",
    nameUr: "لاہور",
    provinceEn: "Punjab",
    provinceUr: "پنجاب",
    metaTitleEn: "Fresh Farm Produce Delivery in Lahore",
    metaDescriptionEn:
      "Order fresh vegetables, fruits and seasonal crops directly from farmers near Lahore. Compare farm-gate PKR prices, Badami Bagh mandi rates and QR origin.",
    navLabelEn: "Lahore",
    metaTitleUr: "لاہور میں فارم سے براہِ راست تازہ پیداوار",
    metaDescriptionUr:
      "لاہور کے قریبی فارموں سے براہِ راست تازہ سبزیاں، پھل اور موسمی فصلیں منگوائیں۔ فارم گیٹ قیمتیں، بادامی باغ منڈی ریٹ اور QR ٹریس ایبلٹی دیکھیں۔",
    navLabelUr: "لاہور",
    h1En: "Fresh farm produce direct to Lahore",
    h1Ur: "لاہور میں فارم سے براہِ راست تازہ پیداوار",
    leadEn:
      "Browse seasonal vegetables, fruits and grains listed directly by farmers supplying Lahore. Compare transparent farm-gate prices in PKR against Badami Bagh wholesale mandi benchmarks, review quality grades and verify every batch with a QR traceability record.",
    leadUr:
      "لاہور کے لیے کسانوں کی براہِ راست لسٹ کی گئی موسمی سبزیاں، پھل اور اناج دیکھیں۔ بادامی باغ سبزی منڈی کے سرکاری نرخوں کے مقابلے میں فارم گیٹ قیمتیں اور QR ٹریس ایبلٹی جانچیں۔",
    mandiEn: "Badami Bagh Sabzi Mandi (AMIS Punjab)",
    mandiUr: "بادامی باغ سبزی منڈی (AMIS پنجاب)",
    mandiUrl: "https://www.amis.pk/",
    mandiNotesEn:
      "Daily wholesale minimum, maximum and Fair Quality Price (FQP) sheets published by Market Committee Lahore for potatoes, onions, tomatoes, seasonal vegetables and citrus.",
    mandiNotesUr:
      "مارکیٹ کمیٹی لاہور کی طرف سے آلو، پیاز، ٹماٹر، موسمی سبزیوں اور ترشاوہ پھلوں کے لیے روزانہ شائع ہونے والی کم از کم، زیادہ سے زیادہ اور معیاری (FQP) تھوک قیمتیں۔",
    seasonalEn: [
      "Winter (Nov–Feb): peas, cauliflower, carrots, spinach, radish and Punjab kinnow",
      "Spring (Mar–May): potatoes, onions, cucumbers, early melons and wheat harvest",
      "Summer & Monsoon (Jun–Sep): mangoes, okra, bitter gourd, tomatoes and basmati crop prep",
    ],
    seasonalUr: [
      "سردی (نومبر تا فروری): مٹر، پھول گوبھی، گاجر، پالک، مولی اور پنجابی کینو",
      "بہار (مارچ تا مئی): آلو، پیاز، کھیرا، خربوزہ اور گندم کی کٹائی",
      "گرمی اور برسات (جون تا ستمبر): آم، بھنڈی، کریلا، ٹماٹر اور باسمتی چاول کا موسم",
    ],
    faqsEn: [
      {
        q: "How can I buy fresh vegetables directly from farmers in Lahore?",
        a: "Browse active listings on Farm2Fork, compare farm location, grade and PKR price per unit, add items to your cart and review the distance-based delivery quote before paying via Safepay.",
      },
      {
        q: "Where do today's Lahore sabzi mandi rates come from?",
        a: "Official wholesale rates for Lahore's Badami Bagh market are published daily by AMIS Punjab and Market Committee Lahore at amis.pk. See our mandi rates page for details.",
      },
      {
        q: "Does Farm2Fork deliver everywhere in Lahore?",
        a: "Farm2Fork is currently in pilot, so delivery availability depends on which registered farmers and transport partners cover your area. You always see the distance-based delivery quote before confirming an order.",
      },
    ],
    faqsUr: [
      {
        q: "لاہور میں کسانوں سے براہِ راست تازہ سبزیاں کیسے خریدیں؟",
        a: "Farm2Fork پر فعال لسٹنگز دیکھیں، فارم کا مقام، گریڈ اور فی اکائی روپے کی قیمت کا موازنہ کریں، کارٹ میں شامل کریں اور ادائیگی سے پہلے فاصلے پر مبنی ڈیلیوری کوٹیشن دیکھیں۔",
      },
      {
        q: "لاہور کے آج کے سبزی منڈی ریٹ کہاں سے آتے ہیں؟",
        a: "لاہور کی بادامی باغ منڈی کے سرکاری تھوک نرخ AMIS پنجاب اور مارکیٹ کمیٹی لاہور روزانہ amis.pk پر شائع کرتے ہیں۔ تفصیل کے لیے ہمارا منڈی ریٹ صفحہ دیکھیں۔",
      },
      {
        q: "کیا Farm2Fork لاہور کے ہر علاقے میں ڈیلیوری کرتا ہے؟",
        a: "Farm2Fork فی الحال پائلٹ مرحلے میں ہے، اس لیے ڈیلیوری کی دستیابی آپ کے علاقے میں رجسٹرڈ کسانوں اور ٹرانسپورٹ پارٹنرز پر منحصر ہے۔ آرڈر سے پہلے ڈیلیوری کوٹیشن واضح طور پر دکھائی جاتی ہے۔",
      },
    ],
    searchMatch: ["lahore", "kasur", "sheikhupura", "okara", "punjab"],
  },
  {
    slug: "islamabad",
    nameEn: "Islamabad & Rawalpindi",
    nameUr: "اسلام آباد اور راولپنڈی",
    provinceEn: "Islamabad / Punjab",
    provinceUr: "اسلام آباد / پنجاب",
    metaTitleEn: "Fresh Farm Produce in Islamabad & Pindi",
    metaDescriptionEn:
      "Buy fresh vegetables and fruits directly from farmers serving Islamabad and Rawalpindi. See farm prices, quality grades and QR-verified produce origins.",
    navLabelEn: "Islamabad",
    metaTitleUr: "اسلام آباد اور راولپنڈی میں تازہ فارم پیداوار",
    metaDescriptionUr:
      "اسلام آباد اور راولپنڈی کے لیے کسانوں سے براہِ راست تازہ سبزیاں اور پھل خریدیں۔ فارم کی قیمت، معیار کا گریڈ اور QR کوڈ کے ذریعے ماخذ کی تصدیق دیکھیں۔",
    navLabelUr: "اسلام آباد",
    h1En: "Fresh farm produce for Islamabad & Rawalpindi",
    h1Ur: "اسلام آباد اور راولپنڈی کے لیے تازہ فارم پیداوار",
    leadEn:
      "Discover direct farm-to-buyer produce listings serving the twin cities. Compare farm-gate pricing in PKR, see quality grades and pickup locations up front, and trace each order through its recorded Hyperledger Fabric journey.",
    leadUr:
      "جڑواں شہروں اسلام آباد اور راولپنڈی کے لیے براہِ راست فارم سے خریدار تک تازہ پیداوار کی لسٹنگز دیکھیں۔ قیمت، معیار کا گریڈ اور پک اپ مقام پہلے جانیں اور ہر آرڈر کا QR سفر دیکھیں۔",
    mandiEn: "Rawalpindi / Islamabad Sabzi Mandi (I-11 & AMIS Punjab)",
    mandiUr: "راولپنڈی / اسلام آباد سبزی منڈی (آئی الیون اور AMIS پنجاب)",
    mandiUrl: "https://www.amis.pk/",
    mandiNotesEn:
      "Regional reference pricing for twin-city households, restaurants and retailers sourcing vegetables and fruits from Potohar, Punjab and northern orchards.",
    mandiNotesUr:
      "پوٹھوہار، پنجاب اور شمالی باغات سے آنے والی سبزیوں اور پھلوں کے لیے جڑواں شہروں کے سرکاری تھوک ریٹ حوالہ جات۔",
    seasonalEn: [
      "Winter (Nov–Feb): spinach, turnip, carrots, peas, citrus and dry-area greens",
      "Spring (Mar–May): strawberries, potatoes, tomatoes, onions and fresh herbs",
      "Summer & Autumn (Jun–Oct): mangoes, peaches, apples, plums and okra",
    ],
    seasonalUr: [
      "سردی (نومبر تا فروری): پالک، شلجم، گاجر، مٹر اور ترشاوہ پھل",
      "بہار (مارچ تا مئی): اسٹرابیری، آلو، ٹماٹر، پیاز اور تازہ سبز مصالحے",
      "گرمی اور خزاں (جون تا اکتوبر): آم، آڑو، سیب، آلو بخارا اور بھنڈی",
    ],
    faqsEn: [
      {
        q: "Where can I order direct-from-farm vegetables in Islamabad and Rawalpindi?",
        a: "Farm2Fork lists active produce directly from registered farmers with transparent PKR pricing, quality grades and pickup city/province details. Browse the marketplace to see what is currently available near the twin cities.",
      },
      {
        q: "How is delivery priced to Islamabad or Rawalpindi addresses?",
        a: "Delivery fees are calculated from the estimated road distance between the farm's pickup pin and your delivery location. You review the full itemised quote before paying.",
      },
      {
        q: "Can restaurants and retailers in Islamabad order in bulk?",
        a: "Yes. Restaurants, retailers and wholesalers can create a buyer account to compare grades, place farm-specific orders and inspect each order's QR traceability record.",
      },
    ],
    faqsUr: [
      {
        q: "اسلام آباد اور راولپنڈی میں براہِ راست فارم کی سبزیاں کہاں سے منگوائیں؟",
        a: "Farm2Fork پر رجسٹرڈ کسانوں کی فعال لسٹنگز شفاف روپے کی قیمت، گریڈ اور پک اپ شہر کے ساتھ موجود ہیں۔ جڑواں شہروں کے قریب دستیاب پیداوار مارکیٹ پلیس میں دیکھیں۔",
      },
      {
        q: "اسلام آباد یا راولپنڈی میں ڈیلیوری فیس کیسے طے ہوتی ہے؟",
        a: "ڈیلیوری فیس فارم کے پک اپ مقام اور آپ کے ڈیلیوری پتے کے درمیان اندازاً فاصلے پر مبنی ہوتی ہے۔ ادائیگی سے پہلے مکمل کوٹیشن سامنے آتی ہے۔",
      },
      {
        q: "کیا اسلام آباد کے ریستوران اور ریٹیلرز بڑے آرڈر دے سکتے ہیں؟",
        a: "جی ہاں۔ ریستوران، ریٹیلرز اور تھوک فروش خریدار اکاؤنٹ بنا کر گریڈ کا موازنہ اور فارم کے مطابق آرڈر دے سکتے ہیں۔",
      },
    ],
    searchMatch: ["islamabad", "rawalpindi", "attock", "chakwal", "potohar"],
  },
  {
    slug: "karachi",
    nameEn: "Karachi",
    nameUr: "کراچی",
    provinceEn: "Sindh",
    provinceUr: "سندھ",
    metaTitleEn: "Fresh Farm Produce Delivery in Karachi",
    metaDescriptionEn:
      "Discover direct farm produce listings for Karachi alongside Super Highway Sabzi Mandi rate references, transparent PKR pricing and QR origin tracking.",
    navLabelEn: "Karachi",
    metaTitleUr: "کراچی میں فارم سے براہِ راست تازہ پیداوار",
    metaDescriptionUr:
      "کراچی کے لیے براہِ راست فارم لسٹنگز، سپر ہائی وے سبزی منڈی ریٹ حوالہ جات، شفاف روپے کی قیمتیں اور QR کوڈ کے ذریعے ماخذ کی تصدیق دیکھیں۔",
    navLabelUr: "کراچی",
    h1En: "Fresh farm produce direct to Karachi",
    h1Ur: "کراچی میں فارم سے براہِ راست تازہ پیداوار",
    leadEn:
      "Explore direct-from-farm produce listings and wholesale benchmark context for Karachi. Compare named farms, transparent PKR prices and Super Highway Sabzi Mandi references, with QR traceability on every recorded order.",
    leadUr:
      "کراچی کے لیے براہِ راست فارم سے پیداوار کی لسٹنگز اور تھوک منڈی کے حوالہ جات دیکھیں۔ فارم کا نام، روپے کی قیمت اور سپر ہائی وے سبزی منڈی ریٹ کے ساتھ QR ٹریس ایبلٹی جانچیں۔",
    mandiEn: "Karachi Super Highway Sabzi Mandi (Bureau of Supply & Prices, Sindh)",
    mandiUr: "کراچی سپر ہائی وے سبزی منڈی (بیورو آف سپلائی اینڈ پرائسز، سندھ)",
    mandiUrl: "https://agri.sindh.gov.pk/",
    mandiNotesEn:
      "Sindh's largest wholesale fruit and vegetable hub supplying Karachi households, restaurants and inter-provincial routes.",
    mandiNotesUr:
      "سندھ کی سب سے بڑی تازہ پیداوار منڈی جو کراچی کے گھروں، ریستورانوں اور صوبائی تجارت کو سپلائی کرتی ہے۔",
    seasonalEn: [
      "Winter (Nov–Feb): tomatoes, peas, cauliflower, carrots, chilies and leafy greens",
      "Spring (Mar–May): onions, gourds, cucumbers, melons and early Sindhri mangoes",
      "Summer & Monsoon (Jun–Sep): Sindhri mangoes, okra, ridge gourd and banana lots",
    ],
    seasonalUr: [
      "سردی (نومبر تا فروری): ٹماٹر، مٹر، پھول گوبھی، گاجر، مرچیں اور ہری سبزیاں",
      "بہار (مارچ تا مئی): پیاز، لوکی، کھیرا، خربوزہ اور ابتدائی سندھڑی آم",
      "گرمی اور برسات (جون تا ستمبر): سندھڑی آم، بھنڈی، توری اور کیلے",
    ],
    faqsEn: [
      {
        q: "How can Karachi buyers verify where their vegetables and fruit came from?",
        a: "Every Farm2Fork listing names the farm and quality grade, and recorded orders include a QR code linking to the farm, collection, transport and delivery journey on Hyperledger Fabric.",
      },
      {
        q: "Which official mandi rate source covers Karachi?",
        a: "Wholesale and price-control guidance for Sindh and Karachi is overseen by the Bureau of Supply & Prices, Government of Sindh (agri.sindh.gov.pk), with trading centered at the Super Highway Sabzi Mandi.",
      },
      {
        q: "Is Farm2Fork available in Karachi right now?",
        a: "Farm2Fork is in pilot, so listings and transport partners expand gradually as farmers register. Check the marketplace for current active produce across Pakistan.",
      },
    ],
    faqsUr: [
      {
        q: "کراچی کے خریدار اپنی سبزیوں اور پھلوں کے ماخذ کی تصدیق کیسے کریں؟",
        a: "Farm2Fork کی ہر لسٹنگ فارم کا نام اور گریڈ بتاتی ہے، اور ریکارڈ شدہ آرڈر کے QR کوڈ سے Hyperledger Fabric پر فارم، پک اپ اور ڈیلیوری کا سفر دیکھا جا سکتا ہے۔",
      },
      {
        q: "کراچی کے لیے کون سا سرکاری منڈی ریٹ ذریعہ ہے؟",
        a: "سندھ اور کراچی کے تھوک نرخ اور رہنمائی بیورو آف سپلائی اینڈ پرائسز، حکومتِ سندھ (agri.sindh.gov.pk) کی طرف سے جاری ہوتی ہے۔",
      },
      {
        q: "کیا Farm2Fork اس وقت کراچی میں دستیاب ہے؟",
        a: "Farm2Fork پائلٹ مرحلے میں ہے اور کسانوں و ٹرانسپورٹ پارٹنرز کی رجسٹریشن کے ساتھ مرحلہ وار پھیل رہا ہے۔ موجودہ فعال لسٹنگز مارکیٹ پلیس میں دیکھیں۔",
      },
    ],
    searchMatch: ["karachi", "hyderabad", "thatta", "badin", "mirpurkhas", "sindh"],
  },
];

export function getCity(slug: string): CityPageData | undefined {
  return CITIES.find((city) => city.slug === slug);
}

export function cityPath(slug: CitySlug | string): string {
  return `/cities/${slug}`;
}

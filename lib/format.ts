type Locale = "en" | "ur";

const localeTags = { en: "en-PK", ur: "ur-PK" };
const pkrOptions = {
  style: "currency",
  currency: "PKR",
  currencyDisplay: "code",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
} satisfies Intl.NumberFormatOptions;
const amountFormatters = {
  en: new Intl.NumberFormat(localeTags.en, pkrOptions),
  ur: new Intl.NumberFormat(localeTags.ur, pkrOptions),
};

export function formatPkr(amount: number, locale: Locale = "en"): string {
  return amountFormatters[locale].format(amount);
}

export function formatPakistanDate(value: string, locale: Locale = "en", includeTime = false): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(localeTags[locale], {
    dateStyle: "medium",
    timeStyle: includeTime ? "short" : undefined,
    timeZone: "Asia/Karachi",
  }).format(date);
}

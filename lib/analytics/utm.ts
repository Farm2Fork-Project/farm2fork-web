export const UTM_SESSION_STORAGE_KEY = "f2f.analytics.utm.session.v1";
export const UTM_FIRST_TOUCH_STORAGE_KEY = "f2f.analytics.utm.first.v1";
const FIRST_TOUCH_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

export type AdClickIdType = "gclid" | "fbclid" | "ttclid" | "msclkid";

export type UtmAttribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  ad_click_id_type?: AdClickIdType;
  landing_path: string;
  referrer_host?: string;
  captured_at: number;
};

export type CaptureUtmResult = {
  captured: boolean;
  isFirstTouch: boolean;
  attribution: UtmAttribution | null;
};

const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

const CLICK_ID_KEYS: readonly AdClickIdType[] = [
  "gclid",
  "fbclid",
  "ttclid",
  "msclkid",
];

function cleanValue(raw: string | null | undefined, maxLen = 100): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function parseReferrerHost(referrer: string | undefined): string | undefined {
  if (!referrer?.trim()) return undefined;
  try {
    return cleanValue(new URL(referrer).hostname);
  } catch {
    return undefined;
  }
}

export function parseUtmFromSearchParams(
  searchParams: URLSearchParams,
  landingPath: string,
  referrer?: string,
  now = Date.now(),
): UtmAttribution | null {
  const attribution: UtmAttribution = {
    landing_path: cleanValue(landingPath || "/", 100) ?? "/",
    captured_at: now,
  };
  let hasCampaignSignal = false;

  for (const key of UTM_KEYS) {
    const value = cleanValue(searchParams.get(key));
    if (value) {
      attribution[key] = value;
      hasCampaignSignal = true;
    }
  }

  for (const clickKey of CLICK_ID_KEYS) {
    const value = cleanValue(searchParams.get(clickKey));
    if (value) {
      attribution.ad_click_id_type = clickKey;
      hasCampaignSignal = true;
      break;
    }
  }

  if (!hasCampaignSignal) return null;

  const referrerHost = parseReferrerHost(referrer);
  if (referrerHost) attribution.referrer_host = referrerHost;

  return attribution;
}

function readStorage<T>(storage: Storage | null, key: string): T | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    if (!parsed || typeof parsed !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStorage(storage: Storage | null, key: string, value: unknown): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage may be unavailable in private browsing or restricted contexts. */
  }
}

function safeSessionStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

function safeLocalStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readSessionUtm(): UtmAttribution | null {
  return readStorage<UtmAttribution>(safeSessionStorage(), UTM_SESSION_STORAGE_KEY);
}

export function readFirstTouchUtm(now = Date.now()): UtmAttribution | null {
  const stored = readStorage<UtmAttribution>(safeLocalStorage(), UTM_FIRST_TOUCH_STORAGE_KEY);
  if (!stored) return null;
  if (
    typeof stored.captured_at !== "number" ||
    now - stored.captured_at > FIRST_TOUCH_MAX_AGE_MS
  ) {
    return null;
  }
  return stored;
}

export function captureUtmFromLocation(
  location: { pathname: string; search: string },
  referrer?: string,
  now = Date.now(),
): CaptureUtmResult {
  const params = new URLSearchParams(location.search);
  const parsed = parseUtmFromSearchParams(params, location.pathname, referrer, now);
  if (!parsed) {
    return {
      captured: false,
      isFirstTouch: false,
      attribution: readSessionUtm() ?? readFirstTouchUtm(now),
    };
  }

  writeStorage(safeSessionStorage(), UTM_SESSION_STORAGE_KEY, parsed);

  const existingFirst = readFirstTouchUtm(now);
  const isFirstTouch = !existingFirst;
  if (isFirstTouch) {
    writeStorage(safeLocalStorage(), UTM_FIRST_TOUCH_STORAGE_KEY, parsed);
  }

  return {
    captured: true,
    isFirstTouch,
    attribution: parsed,
  };
}

export function getActiveUtmParams(now = Date.now()): Record<string, string> {
  const source = readSessionUtm() ?? readFirstTouchUtm(now);
  if (!source) return {};
  const result: Record<string, string> = {};
  if (source.utm_source) result.utm_source = source.utm_source;
  if (source.utm_medium) result.utm_medium = source.utm_medium;
  if (source.utm_campaign) result.utm_campaign = source.utm_campaign;
  if (source.utm_term) result.utm_term = source.utm_term;
  if (source.utm_content) result.utm_content = source.utm_content;
  if (source.ad_click_id_type) result.ad_click_id_type = source.ad_click_id_type;
  if (source.landing_path) result.landing_path = source.landing_path;
  if (source.referrer_host) result.referrer_host = source.referrer_host;
  return result;
}

export function getFirstTouchUserProperties(now = Date.now()): Record<string, string> {
  const first = readFirstTouchUtm(now);
  if (!first) return {};
  const props: Record<string, string> = {};
  if (first.utm_source) props.first_utm_source = first.utm_source;
  if (first.utm_medium) props.first_utm_medium = first.utm_medium;
  if (first.utm_campaign) props.first_utm_campaign = first.utm_campaign;
  return props;
}

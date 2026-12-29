import { webSession } from "@/lib/auth/web-session";
import { getActiveUtmParams, getFirstTouchUserProperties } from "./utm";

export const DEFAULT_GA_MEASUREMENT_ID = "G-5614VKWJP6";

export type WebAppSurface =
  | "landing"
  | "marketing"
  | "auth"
  | "buyer"
  | "farmer"
  | "transporter"
  | "financial"
  | "trace"
  | "account"
  | "admin";

export type AnalyticsPrimitive = string | number | boolean | null | undefined;
export type AnalyticsItem = Record<string, AnalyticsPrimitive>;
export type AnalyticsParams = Record<string, AnalyticsPrimitive | AnalyticsItem[]>;

export type GtagCommand =
  | ["js", Date]
  | ["config", string, Record<string, unknown>]
  | ["set", "user_properties", Record<string, string | null>]
  | ["event", string, Record<string, unknown>];

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

type AnalyticsSink = (command: string, ...args: unknown[]) => void;

let testSink: AnalyticsSink | null = null;
let currentRoleOverride: string | null = null;
let currentLocaleOverride: "en" | "ur" | null = null;

export function setAnalyticsSinkForTests(sink: AnalyticsSink | null): void {
  testSink = sink;
  if (!sink) {
    currentRoleOverride = null;
    currentLocaleOverride = null;
  }
}

export function resolveGaMeasurementId(): string | null {
  if (process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "false") return null;
  if (process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim()) return null;
  const configured = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return configured || DEFAULT_GA_MEASUREMENT_ID;
}

export function inferWebSurface(pathname: string, role?: string | null): WebAppSurface {
  const path = pathname || "/";
  if (path === "/") {
    return role === "buyer" ? "buyer" : "landing";
  }
  if (path.startsWith("/admin")) return "admin";
  if (path.startsWith("/farmer")) return "farmer";
  if (path.startsWith("/transporter")) return "transporter";
  if (path.startsWith("/financial")) return "financial";
  if (path.startsWith("/trace")) return "trace";
  if (path.startsWith("/account")) return "account";
  if (
    path.startsWith("/login") ||
    path.startsWith("/signup") ||
    path.startsWith("/verify-email") ||
    path.startsWith("/forgot-password")
  ) {
    return "auth";
  }
  if (
    path.startsWith("/product") ||
    path.startsWith("/order/") ||
    path.startsWith("/orders")
  ) {
    return "buyer";
  }
  return "marketing";
}

export function inferWebLocale(pathname: string): "en" | "ur" {
  if (pathname === "/ur" || pathname.startsWith("/ur/")) return "ur";
  if (currentLocaleOverride) return currentLocaleOverride;
  try {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("app_lang");
      if (stored === "ur" || stored === "en") return stored;
    }
  } catch {
    /* ignore storage errors */
  }
  return "en";
}

export function setAnalyticsLocale(locale: "en" | "ur"): void {
  currentLocaleOverride = locale;
  dispatch("set", "user_properties", { preferred_locale: locale });
}

function resolveUserRole(): string {
  if (currentRoleOverride) return currentRoleOverride;
  return webSession.read()?.user.role ?? "guest";
}

function truncateString(value: string, maxLen = 100): string {
  return value.length > maxLen ? value.slice(0, maxLen) : value;
}

function sanitizeValue(value: AnalyticsPrimitive): string | number | undefined {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return truncateString(trimmed);
}

function sanitizeItem(item: AnalyticsItem): Record<string, string | number> {
  const clean: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(item)) {
    const sanitized = sanitizeValue(value);
    if (sanitized !== undefined) clean[key] = sanitized;
  }
  return clean;
}

export function sanitizeParams(params: AnalyticsParams): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  let count = 0;
  for (const [key, value] of Object.entries(params)) {
    if (count >= 25) break;
    if (Array.isArray(value)) {
      clean[key] = value.map(sanitizeItem);
      count++;
      continue;
    }
    const sanitized = sanitizeValue(value);
    if (sanitized !== undefined) {
      clean[key] = sanitized;
      count++;
    }
  }
  return clean;
}

function dispatch(command: string, ...args: unknown[]): void {
  if (testSink) {
    testSink(command, ...args);
    return;
  }
  if (typeof window === "undefined") return;
  if (!resolveGaMeasurementId()) return;
  if (typeof window.gtag === "function") {
    window.gtag(command, ...args);
    return;
  }
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push([command, ...args]);
}

export function trackEvent(
  name: string,
  params: AnalyticsParams = {},
  options?: { includeUtm?: boolean; pathname?: string },
): void {
  const pathname =
    options?.pathname ??
    (typeof window !== "undefined" ? window.location.pathname : "/");
  const role = resolveUserRole();
  const base: AnalyticsParams = {
    app_platform: "web",
    app_surface: inferWebSurface(pathname, role),
    user_role: role,
    app_locale: inferWebLocale(pathname),
  };
  const utm = options?.includeUtm ? getActiveUtmParams() : {};
  const payload = sanitizeParams({ ...base, ...utm, ...params });
  dispatch("event", truncateString(name, 40), payload);
}

export function trackPageView(
  pathname: string,
  search = "",
  title?: string,
): void {
  const pagePath = search ? `${pathname}${search.startsWith("?") ? search : `?${search}`}` : pathname;
  const pageLocation =
    typeof window !== "undefined"
      ? `${window.location.origin}${pagePath}`
      : `https://farm2fork.tech${pagePath}`;
  const pageTitle =
    title ?? (typeof document !== "undefined" ? document.title : undefined);

  trackEvent(
    "page_view",
    {
      page_path: pagePath,
      page_location: pageLocation,
      page_title: pageTitle,
    },
    { includeUtm: true, pathname },
  );
}

export function identifyUser(user: { id: string; role: string } | null): void {
  const role = user?.role ?? "guest";
  currentRoleOverride = role;
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const locale = inferWebLocale(pathname);
  const firstUtm = getFirstTouchUserProperties();

  dispatch("set", "user_properties", {
    user_role: role,
    app_platform: "web",
    preferred_locale: locale,
    ...firstUtm,
  });

  const gaId = resolveGaMeasurementId();
  if (gaId) {
    dispatch("config", gaId, {
      user_id: user?.id ?? null,
      send_page_view: false,
    });
  }
}

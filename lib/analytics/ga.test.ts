import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_GA_MEASUREMENT_ID,
  identifyUser,
  inferWebSurface,
  sanitizeParams,
  setAnalyticsSinkForTests,
  trackEvent,
  trackPageView,
} from "./ga";
import {
  PURCHASED_ORDERS_STORAGE_KEY,
  isRecentlyPaid,
  trackPurchaseOnce,
} from "./events";
import { captureUtmFromLocation } from "./utm";

describe("GA4 web analytics core", () => {
  const calls: Array<{ command: string; args: unknown[] }> = [];

  beforeEach(() => {
    calls.length = 0;
    window.sessionStorage.clear();
    window.localStorage.clear();
    setAnalyticsSinkForTests((command, ...args) => {
      calls.push({ command, args });
    });
  });

  afterEach(() => {
    setAnalyticsSinkForTests(null);
    vi.unstubAllEnvs();
  });

  it("maps routes to consistent web surfaces", () => {
    expect(inferWebSurface("/", "guest")).toBe("landing");
    expect(inferWebSurface("/", "buyer")).toBe("buyer");
    expect(inferWebSurface("/ur")).toBe("marketing");
    expect(inferWebSurface("/login")).toBe("auth");
    expect(inferWebSurface("/farmer")).toBe("farmer");
    expect(inferWebSurface("/financial")).toBe("financial");
    expect(inferWebSurface("/transporter")).toBe("transporter");
    expect(inferWebSurface("/trace/abc")).toBe("trace");
    expect(inferWebSurface("/admin/dashboard")).toBe("admin");
    expect(inferWebSurface("/product/mango-123")).toBe("buyer");
  });

  it("sanitizes booleans to strings, strips nulls, and truncates strings", () => {
    const clean = sanitizeParams({
      ok: true,
      no: false,
      empty: undefined,
      nil: null,
      blank: "   ",
      long: "a".repeat(150),
      count: 42,
      badNum: Number.NaN,
      items: [{ item_id: "1", in_stock: true, skip: null }],
    });
    expect(clean).toEqual({
      ok: "true",
      no: "false",
      long: "a".repeat(100),
      count: 42,
      items: [{ item_id: "1", in_stock: "true" }],
    });
  });

  it("auto-attaches platform context and UTMs on conversion/page_view events", () => {
    captureUtmFromLocation({
      pathname: "/ur",
      search: "?utm_source=meta&utm_medium=paid_social&utm_campaign=ramadan",
    });

    trackPageView("/ur", "?utm_source=meta", "Farm2Fork Urdu");
    const pageEvent = calls.at(-1);
    expect(pageEvent?.command).toBe("event");
    expect(pageEvent?.args[0]).toBe("page_view");
    expect(pageEvent?.args[1]).toMatchObject({
      app_platform: "web",
      app_surface: "marketing",
      app_locale: "ur",
      user_role: "guest",
      utm_source: "meta",
      utm_medium: "paid_social",
      utm_campaign: "ramadan",
    });

    identifyUser({ id: "user-123", role: "buyer" });
    expect(calls.some((c) => c.command === "set" && c.args[0] === "user_properties")).toBe(true);
    expect(
      calls.some(
        (c) =>
          c.command === "config" &&
          c.args[0] === DEFAULT_GA_MEASUREMENT_ID &&
          (c.args[1] as Record<string, unknown>).user_id === "user-123",
      ),
    ).toBe(true);
  });

  it("only treats payments from the last day as new sales", () => {
    const now = Date.parse("2026-12-29T12:00:00.000Z");
    expect(isRecentlyPaid("2026-12-29T11:00:00.000Z", now)).toBe(true);
    expect(isRecentlyPaid("2026-12-28T11:00:00.000Z", now)).toBe(false);
    expect(isRecentlyPaid(undefined, now)).toBe(false);
    expect(isRecentlyPaid("not a date", now)).toBe(false);
  });

  it("deduplicates purchase events per order_id", () => {
    const first = trackPurchaseOnce("ord_1", { value: 2500, paymentType: "safepay" });
    const second = trackPurchaseOnce("ord_1", { value: 2500, paymentType: "safepay" });
    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(calls.filter((c) => c.args[0] === "purchase")).toHaveLength(1);
    expect(window.localStorage.getItem(PURCHASED_ORDERS_STORAGE_KEY)).toContain("ord_1");

    trackEvent("custom_ping", { verified: true });
    expect(calls.at(-1)?.args[1]).toMatchObject({
      app_platform: "web",
      verified: "true",
    });
  });
});

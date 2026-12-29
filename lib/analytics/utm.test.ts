import { beforeEach, describe, expect, it } from "vitest";
import {
  UTM_FIRST_TOUCH_STORAGE_KEY,
  UTM_SESSION_STORAGE_KEY,
  captureUtmFromLocation,
  getActiveUtmParams,
  getFirstTouchUserProperties,
  parseUtmFromSearchParams,
  readFirstTouchUtm,
  readSessionUtm,
} from "./utm";

describe("UTM & ad click-ID attribution", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("returns null when URL has no campaign or click-ID params", () => {
    expect(
      parseUtmFromSearchParams(new URLSearchParams("tab=cart"), "/"),
    ).toBeNull();
  });

  it("captures UTMs, click IDs, landing path, and referrer host", () => {
    const result = captureUtmFromLocation(
      {
        pathname: "/ur",
        search:
          "?utm_source=meta&utm_medium=paid_social&utm_campaign=lahore_launch&utm_content=video_a&fbclid=fb123",
      },
      "https://l.facebook.com/l.php?u=123",
      1_000,
    );

    expect(result.captured).toBe(true);
    expect(result.isFirstTouch).toBe(true);
    expect(readSessionUtm()).toMatchObject({
      utm_source: "meta",
      utm_medium: "paid_social",
      utm_campaign: "lahore_launch",
      utm_content: "video_a",
      ad_click_id_type: "fbclid",
      landing_path: "/ur",
      referrer_host: "l.facebook.com",
    });
    expect(readFirstTouchUtm(1_000)).toMatchObject({
      utm_source: "meta",
      utm_campaign: "lahore_launch",
    });
    expect(getActiveUtmParams(1_000)).toEqual({
      utm_source: "meta",
      utm_medium: "paid_social",
      utm_campaign: "lahore_launch",
      utm_content: "video_a",
      ad_click_id_type: "fbclid",
      landing_path: "/ur",
      referrer_host: "l.facebook.com",
    });
    expect(getFirstTouchUserProperties(1_000)).toEqual({
      first_utm_source: "meta",
      first_utm_medium: "paid_social",
      first_utm_campaign: "lahore_launch",
    });
  });

  it("preserves first-touch while updating session/last-touch on a new campaign", () => {
    captureUtmFromLocation(
      { pathname: "/", search: "?utm_source=google&utm_medium=cpc&utm_campaign=first" },
      undefined,
      1_000,
    );
    const second = captureUtmFromLocation(
      { pathname: "/for-buyers", search: "?utm_source=tiktok&utm_medium=paid&utm_campaign=second" },
      undefined,
      2_000,
    );

    expect(second.captured).toBe(true);
    expect(second.isFirstTouch).toBe(false);
    expect(readFirstTouchUtm(2_000)?.utm_campaign).toBe("first");
    expect(readSessionUtm()?.utm_campaign).toBe("second");
    expect(getActiveUtmParams(2_000).utm_source).toBe("tiktok");
  });

  it("falls back to first-touch when sessionStorage is cleared and expires after 90 days", () => {
    captureUtmFromLocation(
      { pathname: "/", search: "?gclid=abc123&utm_source=google&utm_campaign=spring" },
      undefined,
      1_000,
    );
    window.sessionStorage.removeItem(UTM_SESSION_STORAGE_KEY);
    expect(getActiveUtmParams(2_000).utm_campaign).toBe("spring");

    const ninetyOneDaysLater = 1_000 + 91 * 24 * 60 * 60 * 1000;
    expect(readFirstTouchUtm(ninetyOneDaysLater)).toBeNull();
    expect(window.localStorage.getItem(UTM_FIRST_TOUCH_STORAGE_KEY)).not.toBeNull();
  });
});

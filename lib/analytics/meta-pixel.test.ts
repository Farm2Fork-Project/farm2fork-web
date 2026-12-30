import { afterEach, expect, it, vi } from "vitest";
import { META_PIXEL_SCRIPT, isMetaPixelEnabled } from "./meta-pixel";

afterEach(() => vi.unstubAllEnvs());

it("initialises the pixel and sends one PageView", () => {
  expect(META_PIXEL_SCRIPT).toContain("fbq('init', '3488415121365470')");
  expect(META_PIXEL_SCRIPT.match(/fbq\('track', 'PageView'\)/g)).toHaveLength(1);
});

it("is on by default and follows the analytics off switches", () => {
  vi.stubEnv("NEXT_PUBLIC_ANALYTICS_ENABLED", "");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL", "");
  expect(isMetaPixelEnabled()).toBe(true);
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL", "http://localhost:9099");
  expect(isMetaPixelEnabled()).toBe(false);
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL", "");
  vi.stubEnv("NEXT_PUBLIC_ANALYTICS_ENABLED", "false");
  expect(isMetaPixelEnabled()).toBe(false);
});

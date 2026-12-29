import { execFileSync } from "node:child_process";
import path from "node:path";
import { test as base, expect, type Page } from "@playwright/test";

export const PASSWORD = "qa-local-password-1";
export const DROPOFF = { latitude: 31.5204, longitude: 74.3587 };
export const email = (who: string) => `${who}@qa.farm2fork.test`;

const backend = path.resolve(__dirname, "../../farm2fork-backend");

/** Fresh, deterministic data through the backend's own seed script. */
export function seed() {
  execFileSync("node", ["qa/seed.mjs"], { cwd: backend, stdio: "pipe" });
}

export async function setAiMode(mode: string) {
  await fetch("http://127.0.0.1:8101/__mode", { method: "POST", body: JSON.stringify({ mode }) });
}

const isLocal = (url: string) => /^(https?|ws):\/\/(localhost|127\.0\.0\.1)[:/]|^(data|blob):/.test(url);
// Map tiles are expected; they are answered locally with a blank image.
const isMapTile = (url: string) => url.startsWith("https://tile.openstreetmap.org/");
const BLANK_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

/**
 * Nothing may leave this machine. Any other outside request is blocked and
 * fails the test, as does an uncaught page error.
 */
export const test = base.extend<{ offlineGuard: void }>({
  offlineGuard: [
    async ({ context }, use) => {
      const outside: string[] = [];
      const crashes: string[] = [];
      await context.route(
        (url) => !isLocal(url.href),
        async (route) => {
          const url = route.request().url();
          if (isMapTile(url)) return route.fulfill({ contentType: "image/png", body: BLANK_PNG });
          outside.push(url);
          return route.abort();
        },
      );
      // Each test is its own client, so the real sign-in rate limit is not shared.
      const ip = `10.${[0, 1, 2].map(() => Math.floor(Math.random() * 250) + 1).join(".")}`;
      await context.route("http://localhost:3102/api/**", (route) =>
        route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": ip } }),
      );
      context.on("page", (page) => page.on("pageerror", (e) => crashes.push(e.message)));
      await use();
      expect(outside, "requests left this machine").toEqual([]);
      expect(crashes, "uncaught page errors").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export async function signIn(page: Page, who: string, password = PASSWORD) {
  await page.goto("/login");
  await page.locator("#login-email").fill(email(who));
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Log In", exact: true }).click();
}

export async function pick(page: Page, inputId: string, text: string) {
  await page.locator(`#${inputId}`).fill(text);
  await page.getByRole("option", { name: text, exact: true }).click();
}

/** Waits for a Leaflet zoom animation (if one started) to finish. */
export async function mapSettled(page: Page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(page.locator(".leaflet-zoom-anim")).toHaveCount(0);
}

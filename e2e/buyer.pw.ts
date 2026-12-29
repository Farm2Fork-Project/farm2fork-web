// F03 (buy and pay), F05 (public trace) and F07 (network failure) in the browser.
import { test, expect, seed, signIn, pick, mapSettled, DROPOFF } from "./support";
import type { Page } from "@playwright/test";

test.beforeAll(seed);
test.use({ geolocation: DROPOFF, permissions: ["geolocation"] });

async function fillCheckout(page: Page) {
  await signIn(page, "buyer");
  await expect(page).toHaveURL("http://localhost:3101/");
  await page.getByText("Chaunsa Mangoes").first().click();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await page.getByRole("button", { name: "View cart" }).first().click();
  await pick(page, "checkout-province", "Punjab");
  await pick(page, "checkout-city", "Lahore");
  await page.getByLabel("Street, area or landmark").fill("21 Market Road");
  await page.getByRole("button", { name: "Use my current location" }).click();
  await expect(page.getByText("Order total", { exact: true })).toBeVisible();
  await mapSettled(page);
}

const placeOrder = (page: Page) => page.getByRole("button", { name: /^Place order/ });

test("a buyer orders, pays and can trace the produce", async ({ page }) => {
  await fillCheckout(page);
  await placeOrder(page).click();
  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible();
  await page.getByRole("button", { name: "View orders" }).click();
  await expect(page.getByText(/Chaunsa Mangoes|QA Farm 1/).first()).toBeVisible();

  const listed = await (await fetch("http://127.0.0.1:3102/api/products?search=Chaunsa")).json();
  await page.context().clearCookies();
  await page.goto(`/trace/${listed.data[0].id}`);
  await expect(page.getByText("Chaunsa Mangoes").first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("21 Market Road");
});

const orderCount = async (page: Page) =>
  (await (await page.request.get("http://localhost:3102/api/orders")).json()).data.length;

test("an order request that never arrives shows an error and can be retried", async ({ page }) => {
  seed();
  await fillCheckout(page);
  let drop = true;
  await page.route("http://localhost:3102/api/orders", (route) => {
    if (route.request().method() === "POST" && drop) return route.abort("connectionreset");
    return route.continue();
  });
  await placeOrder(page).click();
  await expect(page.locator(".checkout-panel [role=alert]")).toBeVisible();
  drop = false;
  await placeOrder(page).click();
  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible();
  expect(await orderCount(page)).toBe(1);
});

// KNOWN DEFECT: POST /orders has no idempotency key. Remove `.fail` once fixed.
test("retrying after a lost response does not create a second order", async ({ page }) => {
  seed();
  await fillCheckout(page);
  let lose = true;
  await page.route("http://localhost:3102/api/orders", async (route) => {
    if (route.request().method() === "POST" && lose) {
      await route.fetch(); // the server saves the order...
      return route.abort("connectionreset"); // ...but the browser never hears back
    }
    return route.continue();
  });
  await placeOrder(page).click();
  await expect(page.locator(".checkout-panel [role=alert]")).toBeVisible();
  lose = false;
  await placeOrder(page).click();
  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible();
  expect(await orderCount(page)).toBe(1);
});

test("when the API is unreachable, a portal offers a retry that works", async ({ page }) => {
  await signIn(page, "farmer");
  await expect(page).toHaveURL(/\/farmer$/);
  await page.route("http://localhost:3102/api/**", (route) => route.abort("connectionrefused"));
  await page.reload();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page.unrouteAll();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("link", { name: "Create", exact: true }).first()).toBeVisible();
});

test("placing an order while the map is still zooming does not crash", async ({ page }) => {
  seed();
  await fillCheckout(page);
  // Hold the last reply of checkout so the zoom can start just before the map
  // is replaced by the receipt. The shared guard fails the test on page errors.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("http://localhost:3102/api/payments", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch();
    await held;
    return route.fulfill({ response });
  });
  await placeOrder(page).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.locator(".leaflet-zoom-anim")).toHaveCount(1, { timeout: 2000 });
  release();
  await expect(page.getByRole("heading", { name: "Order placed" })).toBeVisible();
  // Leaflet ends a zoom on a 250ms timer; a later, longer timer runs after it.
  await page.evaluate(() => new Promise((done) => setTimeout(done, 300)));
});

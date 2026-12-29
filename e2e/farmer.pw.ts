// F02 (list produce with AI help) and F08 (AI down) in the browser.
import { test, expect, seed, signIn, setAiMode } from "./support";
import type { Page } from "@playwright/test";

test.beforeAll(seed);
test.afterEach(() => setAiMode("pass"));

async function openCreate(page: Page) {
  await signIn(page, "farmer");
  await expect(page).toHaveURL(/\/farmer$/);
  await page.getByRole("link", { name: "Create", exact: true }).first().click();
  await expect(page.locator("#farmer-product-name")).toBeVisible();
}

async function fill(page: Page, name: string) {
  await page.locator("#farmer-product-name").fill(name);
  await page.locator("#farmer-product-category").selectOption({ label: "Fruits" });
  await page.getByLabel("Price per unit (Rs.)").fill("320");
  await page.getByLabel(/quantity|stock/i).first().fill("25");
}

test("a price suggestion can be applied and the listing published", async ({ page }) => {
  await openCreate(page);
  await fill(page, "Chaunsa Mangoes");
  await page.getByRole("button", { name: "Suggest a price" }).click();
  await page.getByRole("button", { name: /^Use Rs / }).click();
  await expect(page.getByLabel("Price per unit (Rs.)")).not.toHaveValue("320");
  await page.getByRole("button", { name: "Publish Listing" }).click();
  await expect(page.getByText("Listing published successfully.")).toBeVisible();
});

// The service's health check fails too, so price help is switched off up front.
for (const mode of ["down", "error500", "garbage"]) {
  test(`with the AI ${mode}, price help is off with a notice and publishing works`, async ({ page }) => {
    await setAiMode(mode);
    await openCreate(page);
    await fill(page, `Manual ${mode}`);
    await expect(page.getByText(/isn't reachable right now/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Suggest a price" })).toBeDisabled();
    await page.getByRole("button", { name: "Publish Listing" }).click();
    await expect(page.getByText("Listing published successfully.")).toBeVisible();
  });
}

// Health passes but the answer is bad or late.
for (const mode of ["badschema", "slow"]) {
  test(`with the AI ${mode}, the farmer is told and can still publish by hand`, async ({ page }) => {
    await setAiMode(mode);
    await openCreate(page);
    await fill(page, `Manual ${mode}`);
    await page.getByRole("button", { name: "Suggest a price" }).click();
    await expect(page.getByText(/isn't reachable right now|Something went wrong/).first()).toBeVisible();
    await page.getByRole("button", { name: "Publish Listing" }).click();
    await expect(page.getByText("Listing published successfully.")).toBeVisible();
  });
}

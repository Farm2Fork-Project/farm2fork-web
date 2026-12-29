// F01 and F06 in the browser.
import { test, expect, seed, signIn } from "./support";

test.beforeAll(seed);

test("a signed-out visitor is sent to sign in, then back to their portal", async ({ page }) => {
  await page.goto("/farmer");
  await expect(page).toHaveURL(/\/login\?next=%2Ffarmer/);
  await page.locator("#login-email").fill("farmer@qa.farm2fork.test");
  await page.locator("#login-password").fill("qa-local-password-1");
  await page.getByRole("button", { name: "Log In", exact: true }).click();
  await expect(page).toHaveURL(/\/farmer$/);
  await page.reload();
  await expect(page).toHaveURL(/\/farmer$/);
});

test("a wrong password shows an error and stays on the form", async ({ page }) => {
  await signIn(page, "farmer", "not-the-password");
  await expect(page.locator("[role=alert]").first()).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("a buyer cannot open the admin or farmer portals", async ({ page }) => {
  await signIn(page, "buyer");
  await expect(page).toHaveURL("http://localhost:3101/");
  for (const path of ["/admin/dashboard", "/farmer", "/financial"]) {
    await page.goto(path);
    await expect(page).not.toHaveURL(new RegExp(`${path}$`));
  }
});

for (const [who, path] of [["admin", "/admin/dashboard"], ["partner", "/financial"], ["driver", "/transporter"]]) {
  test(`${who} lands on ${path}`, async ({ page }) => {
    await signIn(page, who);
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}

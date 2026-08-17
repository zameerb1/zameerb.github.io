import { expect, test } from "@playwright/test";

test("landing page renders and routes to sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /deep work/i })).toBeVisible();

  await page.getByRole("link", { name: "Take a seat" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: /come on in/i }),
  ).toBeVisible();
});

test("dashboard redirects signed-out visitors to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

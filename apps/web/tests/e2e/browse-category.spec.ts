import { expect, test } from "@playwright/test";

// Needs the API and a disposable local PostgreSQL: see playwright.config.ts (DATABASE_URL).
test.skip(!process.env.DATABASE_URL, "Set DATABASE_URL to a local, disposable PostgreSQL to run the browse-category e2e.");

test("browse a category from the navigation", async ({ page }) => {
  await page.goto("/categories");
  await page.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: "Electronics" }).click();
  await expect(page.getByRole("heading", { name: "Electronics", level: 1 })).toBeVisible();

  const started = Date.now();
  await page.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: "Phones" }).click();
  await expect(page.getByRole("heading", { name: "Phones", level: 1 })).toBeVisible({ timeout: 3000 });
  expect(Date.now() - started).toBeLessThan(3000);
  await expect(page.getByRole("heading", { name: "phones 31" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Next page" })).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(24);
});

test("an empty category stays in the navigation and shows the empty state", async ({ page }) => {
  await page.goto("/categories/garden");
  await expect(page.getByText("No products in Garden yet")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Categories" }).getByRole("link", { name: "Garden" })).toBeVisible();
});

test("exactly 24 products fit on one page with no next control", async ({ page }) => {
  await page.goto("/categories/audio");
  await expect(page.locator(".card")).toHaveCount(24);
  await expect(page.getByRole("link", { name: "Next page" })).toHaveCount(0);
  await expect(page.getByText("No next page")).toBeVisible();
});

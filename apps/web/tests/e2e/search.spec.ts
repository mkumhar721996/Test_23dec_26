import { expect, test } from "@playwright/test";

test("lists matching products with the term kept in the box (AC1, AC2)", async ({ page }) => {
  await page.goto("/search?q=" + encodeURIComponent("चाय"));
  await expect(page.getByRole("heading", { name: "4 products for “चाय”" })).toBeVisible();
  await expect(page.getByText("Description match")).toBeVisible();
  await expect(page.getByLabel("Search products").first()).toHaveValue("चाय");
});

test("empty state prompts to check the spelling and suggests a name (AC4, AC5, AC6)", async ({ page }) => {
  await page.goto("/search?q=" + encodeURIComponent("चयः"));
  await expect(page.getByText(/check the spelling/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "चाय", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Search “चाय”" })).toBeVisible();
});

test("shows the empty state for a term in another language (AC6, AC8)", async ({ page }) => {
  await page.goto("/search?q=green%20tea");
  await expect(page.getByRole("heading", { name: /No products found for “green tea”/ })).toBeVisible();
  await expect(page.getByText(/check the spelling/i)).toBeVisible();
});

test("shows the error state when the API fails or is too slow (AC7)", async ({ page }) => {
  await page.goto("/search?q=boom");
  await expect(page.getByRole("button", { name: "Retry search" })).toBeVisible();
  await page.goto("/search?q=slow");
  await expect(page.getByRole("alert")).toContainText("Search didn’t finish");
});

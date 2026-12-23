import { expect, test } from "@playwright/test";

test.describe("Create account page", () => {
  test("offers only buyer and seller", async ({ page }) => {
    await page.goto("/sign-up");
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expect(page.getByRole("radio", { name: /warehouse|admin/i })).toHaveCount(0);
    await expect(page.getByText("Warehouse staff and admins join by invitation.")).toBeVisible();
  });
});

test.describe("Sign in page", () => {
  test("shows the form and the signed-out notice", async ({ page }) => {
    await page.goto("/sign-in?reason=inactive");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("status")).toContainText("signed out after 30 minutes of inactivity");
    await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();
  });

  test("does not scroll sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await page.goto("/sign-in");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test.describe("Forgot password page", () => {
  test("asks for an email", async ({ page }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });
});

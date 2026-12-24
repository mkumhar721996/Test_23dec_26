import { expect, test } from "@playwright/test";

const documents = [
  { id: "d1", kind: "government_id", storedAt: "2024-02-14T00:00:00Z", viewableUntil: "2034-12-15T00:00:00Z", expired: false },
  { id: "d2", kind: "bank_statement", storedAt: "2016-02-10T00:00:00Z", viewableUntil: "2026-12-11T00:00:00Z", expired: true },
];

test("viewable and expired documents (AC11, AC15)", async ({ page }) => {
  await page.route("**/sellers/me/documents", (route) =>
    route.fulfill({ json: { storageReview: "approved", documents } }),
  );
  await page.goto("/seller/documents");
  await expect(page.getByText("Storage security review: approved.")).toBeVisible();
  await expect(page.getByText("Stored 14 Feb 2024 · viewable until 15 Dec 2034")).toBeVisible();
  await expect(page.getByText("Expired", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "View document" }).nth(1)).toBeDisabled();
  await expect(page.getByText("10 years, 10 months and 1 day")).toBeVisible();
});

test("the review banner follows the recorded status, not a fixed claim", async ({ page }) => {
  await page.route("**/sellers/me/documents", (route) =>
    route.fulfill({ json: { storageReview: "pending", documents: [] } }),
  );
  await page.goto("/seller/documents");
  await expect(page.getByText("Storage security review: not yet approved.")).toBeVisible();
  await expect(page.getByText("Storage security review: approved.")).toHaveCount(0);
});

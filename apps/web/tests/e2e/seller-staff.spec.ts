import { expect, test, type Page } from "@playwright/test";

const staff = [
  { name: "Maria Okafor", email: "maria@harborpine.example", role: "owner", addedAt: "2026-03-03T00:00:00Z" },
  { name: "Tomas Reyes", email: "tomas@harborpine.example", role: "manager", addedAt: "2026-04-19T00:00:00Z" },
  { name: "Priya Nair", email: "priya@harborpine.example", role: "staff", addedAt: "2026-06-02T00:00:00Z" },
];

async function stubList(page: Page, me: { name: string; role: string }) {
  await page.route("**/sellers/me/staff", (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { staff, me } });
    return route.fallback();
  });
}

test("the owner adds a staff user and sees both listed (AC7, AC10)", async ({ page }) => {
  const added = { name: "Dev Patel", email: "dev@harborpine.example", role: "staff", addedAt: "2026-12-23T00:00:00Z" };
  let list = staff;
  await page.route("**/sellers/me/staff", (route) => {
    if (route.request().method() === "POST") {
      list = [...staff, added];
      return route.fulfill({ json: added });
    }
    return route.fulfill({ json: { staff: list, me: { name: "Maria Okafor", role: "owner" } } });
  });
  await page.goto("/seller/staff");
  for (const role of ["Owner", "Manager", "Staff"]) {
    await expect(page.getByRole("listitem").getByText(role, { exact: true }).first()).toBeVisible();
  }
  await page.getByRole("button", { name: "Add staff user" }).click();
  await page.getByLabel("Full name").fill("Dev Patel");
  await page.getByLabel("Email").fill("dev@harborpine.example");
  await page.getByRole("dialog").getByRole("button", { name: "Add staff user" }).click();
  await expect(page.getByText("Dev Patel was added. This account now has 4 staff users.")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(4);
});

test("a manager is refused with the owner named (AC14)", async ({ page }) => {
  await stubList(page, { name: "Tomas Reyes", role: "manager" });
  await page.goto("/seller/staff");
  await expect(page.getByText("You are signed in as Tomas Reyes (manager).")).toBeVisible();
  await page.getByRole("button", { name: "Add staff user" }).click();
  const refusal = page.getByRole("alert");
  await expect(refusal).toHaveText("Managers cannot add staff users. Ask the account owner, Maria Okafor.");
  await expect(refusal).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a staff user is refused with read-only wording (AC13)", async ({ page }) => {
  await stubList(page, { name: "Priya Nair", role: "staff" });
  await page.goto("/seller/staff");
  await page.getByRole("button", { name: "Add staff user" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Staff users have read-only access and cannot add staff users. Ask the account owner, Maria Okafor.",
  );
});

test("an API refusal is shown in an alert that takes focus (AC13)", async ({ page }) => {
  await page.route("**/sellers/me/staff", (route) => {
    if (route.request().method() === "POST") {
      return route.fulfill({
        status: 403,
        json: { message: "Staff users have read-only access and cannot add staff users. Ask the account owner, Maria Okafor." },
      });
    }
    return route.fulfill({ json: { staff, me: { name: "Maria Okafor", role: "owner" } } });
  });
  await page.goto("/seller/staff");
  await page.getByRole("button", { name: "Add staff user" }).click();
  await page.getByLabel("Full name").fill("Dev Patel");
  await page.getByLabel("Email").fill("dev@harborpine.example");
  await page.getByRole("dialog").getByRole("button", { name: "Add staff user" }).click();
  await expect(page.getByRole("alert")).toBeFocused();
});

test("a load error offers a retry", async ({ page }) => {
  let calls = 0;
  await page.route("**/sellers/me/staff", (route) => {
    calls += 1;
    if (calls === 1) return route.fulfill({ status: 500, json: {} });
    return route.fulfill({ json: { staff, me: { name: "Maria Okafor", role: "owner" } } });
  });
  await page.goto("/seller/staff");
  await expect(page.getByText("Staff users did not load.")).toBeVisible();
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByText("Tomas Reyes")).toBeVisible();
});

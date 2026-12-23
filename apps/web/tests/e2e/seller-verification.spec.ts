import { expect, test, type Page } from "@playwright/test";

const regions = [
  { code: "US-OR", name: "Oregon, United States", taxRegistration: false },
  { code: "CA-ON", name: "Ontario, Canada", taxRegistration: true },
];

const details = {
  businessName: "Harbor & Pine Outfitters",
  region: "US-OR",
  contactName: "Maria Okafor",
  contactEmail: "maria@harborpine.example",
  contactPhone: "+1 206 555 0142",
  address: "418 Harbor Way, Astoria",
};

async function stub(page: Page, status: object, onSubmit?: (body: string) => object) {
  await page.route("**/sellers/regions", (route) => route.fulfill({ json: regions }));
  await page.route("**/sellers/me/verification", (route) => {
    if (route.request().method() === "POST") {
      return route.fulfill({ json: onSubmit?.(route.request().postData() ?? "") ?? { status: "checking" } });
    }
    return route.fulfill({ json: status });
  });
}

async function fillForm(page: Page, region: string, taxId?: string) {
  await page.getByLabel("Business name").fill("Harbor & Pine Outfitters");
  await page.getByLabel("Region").selectOption(region);
  await page.getByLabel("Contact name").fill("Maria Okafor");
  await page.getByLabel("Email").fill("maria@harborpine.example");
  await page.getByLabel("Phone").fill("+1 206 555 0142");
  await page.getByLabel("Business address").fill("418 Harbor Way, Astoria");
  const pdf = { name: "doc.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7 scan") };
  await page.getByLabel("Government ID (PDF, JPG or PNG)").setInputFiles(pdf);
  await page.getByLabel("Bank account (IBAN or account number)").fill("000123454821");
  await page.getByLabel("Bank statement").setInputFiles(pdf);
  if (taxId) await page.getByLabel("Tax ID").fill(taxId);
}

test("a region without tax registration needs no tax details (AC1)", async ({ page }) => {
  let submitted = false;
  await stub(page, { status: "not_submitted" }, () => {
    submitted = true;
    return { status: "checking" };
  });
  await page.goto("/seller/verification");
  await expect(page.getByText("Your region does not require tax registration")).toBeVisible();
  await expect(page.getByLabel("Tax ID")).toHaveCount(0);
  await fillForm(page, "US-OR");
  await page.getByRole("button", { name: "Submit business details" }).click();
  await expect(page.getByText("Running automatic checks")).toBeVisible();
  expect(submitted).toBe(true);
});

test("a taxed region without a tax ID is not accepted (AC8)", async ({ page }) => {
  let submitted = false;
  await stub(page, { status: "not_submitted" }, () => {
    submitted = true;
    return { status: "checking" };
  });
  await page.goto("/seller/verification");
  await page.getByLabel("Region").selectOption("CA-ON");
  await fillForm(page, "CA-ON");
  await page.getByRole("button", { name: "Submit business details" }).click();
  await expect(
    page.getByText("Enter your tax ID. It is required where tax registration applies."),
  ).toBeVisible();
  await expect(page.getByText("Business details not accepted.")).toBeVisible();
  expect(submitted).toBe(false);
});

test("a taxed region with a tax ID is accepted (AC9)", async ({ page }) => {
  await stub(page, { status: "not_submitted" });
  await page.goto("/seller/verification");
  await fillForm(page, "CA-ON", "CA 8231 5567 RT0001");
  await page.getByRole("button", { name: "Submit business details" }).click();
  await expect(page.getByText("Running automatic checks")).toBeVisible();
});

test("the form fits a 375px screen without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await stub(page, { status: "not_submitted" });
  await page.goto("/seller/verification");
  await page.getByLabel("Region").selectOption("CA-ON");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("an unreadable document asks for a new upload (AC12)", async ({ page }) => {
  await stub(page, { status: "action_needed", reuploadKind: "government_id", details });
  await page.goto("/seller/verification");
  await expect(page.getByText("We could not read your government ID.")).toBeVisible();
  await expect(page.getByText("Unreadable file. Choose a new upload.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Upload document again" })).toBeVisible();
});

test("a failed automatic check waits for staff (AC3)", async ({ page }) => {
  await stub(page, { status: "pending_staff_review", submittedAt: "2026-12-23T10:00:00Z" });
  await page.goto("/seller/verification");
  await expect(page.getByText("Waiting for platform staff approval")).toBeVisible();
  await expect(page.getByText("Platform staff review in progress")).toBeVisible();
});

test("a staff approval shows as verified (AC4)", async ({ page }) => {
  await stub(page, { status: "verified", method: "staff", decidedAt: "2026-12-24T09:00:00Z" });
  await page.goto("/seller/verification");
  await expect(page.getByText("Platform staff approved it on 24 Dec 2026.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Add staff users" })).toBeVisible();
});

test("a rejection shows the reason and accepts a resubmission (AC5, AC6)", async ({ page }) => {
  let resubmitted = false;
  await stub(
    page,
    { status: "rejected", reason: "Bank statement too old", details },
    () => {
      resubmitted = true;
      return { status: "checking" };
    },
  );
  await page.goto("/seller/verification");
  await expect(page.getByText("Reason for rejection")).toBeVisible();
  await expect(page.getByText("Bank statement too old")).toBeVisible();
  await page.getByLabel("Bank account (IBAN or account number)").fill("000123454821");
  const pdf = { name: "doc.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7 scan") };
  await page.getByLabel("Bank statement").setInputFiles(pdf);
  await page.getByRole("button", { name: "Resubmit for verification" }).click();
  await expect(page.getByText("Running automatic checks")).toBeVisible();
  expect(resubmitted).toBe(true);
});

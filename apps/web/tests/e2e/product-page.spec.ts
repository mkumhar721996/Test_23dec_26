import { createServer, type Server } from "node:http";
import { expect, test } from "@playwright/test";

const apiPort = Number(process.env.E2E_API_PORT ?? 3101);

const offer = (id: string, sellerName: string, price: number, inStock = true) => ({
  id,
  sellerName,
  price,
  currency: "INR",
  inStock,
  deliveryNote: null,
});

const details = {
  name: "Insulated steel flask 1 L",
  description: "A double-walled stainless steel flask.",
  images: [
    { url: "/a.jpg", alt: "Front view" },
    { url: "/b.jpg", alt: "Lid as cup" },
  ],
  specifications: [{ name: "Capacity", value: "1 litre" }],
};

const page = (id: string, offers: ReturnType<typeof offer>[], selectedOfferId: string) => ({
  product: { id, ...details },
  offers,
  selectedOfferId,
});

const products: Record<string, unknown> = {
  default: page(
    "default",
    [offer("a1", "Kaveri Home Store", 500), offer("a2", "Mehta Traders", 450), offer("a3", "Urban Kitchenware", 520)],
    "a2",
  ),
  oos: page(
    "oos",
    [offer("b1", "Kaveri Home Store", 500), offer("b2", "Mehta Traders", 450, false), offer("b3", "Urban Kitchenware", 520)],
    "b1",
  ),
  tie: page(
    "tie",
    [offer("c1", "Mehta Traders", 450), offer("c2", "Sharma Bazaar", 450), offer("c3", "Urban Kitchenware", 520)],
    "c1",
  ),
};

let stub: Server;

test.beforeAll(async () => {
  stub = createServer((req, res) => {
    const body = products[req.url?.replace("/products/", "") ?? ""];
    res.writeHead(body ? 200 : 404, { "content-type": "application/json" });
    res.end(body ? JSON.stringify(body) : "{}");
  });
  await new Promise<void>((resolve) => stub.listen(apiPort, "127.0.0.1", resolve));
});

test.afterAll(async () => {
  await new Promise((resolve) => stub.close(resolve));
});

test("lists all offers, selects the lowest and follows a new selection (AC1-5, AC10, AC13)", async ({ page }) => {
  await page.goto("/products/default");
  await expect(page.getByText("Kaveri Home Store")).toBeVisible();
  await expect(page.getByText("Urban Kitchenware")).toBeVisible();
  await expect(page.getByLabel(/Mehta Traders/)).toBeChecked();
  await expect(page.locator("#price")).toHaveText("₹450");

  await page.getByLabel(/Urban Kitchenware/).check();
  await expect(page.getByLabel(/Urban Kitchenware/)).toBeChecked();
  await expect(page.locator("#price")).toHaveText("₹520");
  await expect(page.locator("#sellerline")).toContainText("Urban Kitchenware");
});

test("never defaults to an out-of-stock offer (AC11)", async ({ page }) => {
  await page.goto("/products/oos");
  await expect(page.getByLabel(/Mehta Traders/)).toBeDisabled();
  await expect(page.getByLabel(/Kaveri Home Store/)).toBeChecked();
});

test("a tie goes to the offer listed first (AC12)", async ({ page }) => {
  await page.goto("/products/tie");
  await expect(page.getByLabel(/Mehta Traders/)).toBeChecked();
  await expect(page.getByLabel(/Sharma Bazaar/)).not.toBeChecked();
});

test("shows details and does not scroll horizontally at 375px (AC7-9)", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/products/default");
  await expect(page.getByText("A double-walled stainless steel flask.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Lid as cup" })).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "Capacity" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

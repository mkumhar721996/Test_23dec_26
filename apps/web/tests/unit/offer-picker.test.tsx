import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OfferPicker } from "@/components/offer-picker";
import type { OfferDto } from "@/lib/product-page";

const offer = (id: string, sellerName: string, price: number, inStock = true): OfferDto => ({
  id,
  sellerName,
  price,
  currency: "INR",
  inStock,
  deliveryNote: null,
});

const three = [
  offer("a1", "Kaveri Home Store", 500),
  offer("a2", "Mehta Traders", 450),
  offer("a3", "Urban Kitchenware", 520),
];

const render = (offers: OfferDto[], initialSelectedId: string | null) =>
  renderToStaticMarkup(
    <OfferPicker productName="Flask" gallery={null} offers={offers} initialSelectedId={initialSelectedId} />,
  );

function radio(html: string, id: string): string {
  const m = html.match(new RegExp(`<input[^>]*value="${id}"[^>]*>`));
  if (!m) throw new Error(`no radio ${id}`);
  return m[0];
}

describe("OfferPicker", () => {
  it("lists every offer with its price without any interaction (AC1, AC2, AC4)", () => {
    const html = render(three, "a2");
    for (const s of ["Kaveri Home Store", "Mehta Traders", "Urban Kitchenware"]) expect(html).toContain(s);
    for (const p of ["₹500", "₹450", "₹520"]) expect(html).toContain(p);
    expect(html).toContain("3 offers from 3 sellers");
  });

  it("checks only the initially selected offer (AC3)", () => {
    const html = render(three, "a2");
    expect(radio(html, "a2")).toContain('checked=""');
    expect(radio(html, "a1")).not.toContain("checked");
    expect(radio(html, "a3")).not.toContain("checked");
  });

  it("shows the selected offer's price and seller (AC10)", () => {
    const html = render(three, "a2");
    expect(html).toMatch(/id="price"[^>]*>₹450</);
    expect(html).toContain("Sold by <strong>Mehta Traders</strong>");
  });

  it("disables an out-of-stock offer and selects the next one (AC11)", () => {
    const html = render(
      [offer("b1", "Kaveri Home Store", 500), offer("b2", "Mehta Traders", 450, false), offer("b3", "Urban Kitchenware", 520)],
      "b1",
    );
    expect(radio(html, "b2")).toContain('disabled=""');
    expect(html).toContain("Out of stock");
    expect(radio(html, "b1")).toContain('checked=""');
  });

  it("selects only the first of two offers tied on price (AC12)", () => {
    const html = render([offer("c1", "Mehta Traders", 450), offer("c2", "Sharma Bazaar", 450)], "c1");
    expect(radio(html, "c1")).toContain('checked=""');
    expect(radio(html, "c2")).not.toContain("checked");
  });

  it("shows the empty state when there are no offers", () => {
    const html = render([], null);
    expect(html).toContain("No seller offers this product right now");
    expect(html).not.toContain("<fieldset");
  });

  it("shows an alert instead of a price when every offer is out of stock", () => {
    const html = render([offer("d1", "Kaveri Home Store", 500, false)], null);
    expect(html).toContain("Every seller is out of stock right now");
    expect(html).not.toContain('id="price"');
    expect(radio(html, "d1")).toContain('disabled=""');
  });
});

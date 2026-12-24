import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductGallery } from "@/components/product-gallery";
import { ProductDetails } from "@/components/product-details";

const images = [
  { url: "/1.jpg", alt: "Front view" },
  { url: "/2.jpg", alt: "Lid as cup" },
  { url: "/3.jpg", alt: "Inside wall" },
  { url: "/4.jpg", alt: "Carry loop" },
];

describe("ProductGallery", () => {
  it("renders the first image and one button per image (AC8)", () => {
    const html = renderToStaticMarkup(<ProductGallery images={images} />);
    expect(html).toMatch(/<img[^>]*src="\/1\.jpg"[^>]*alt="Front view"/);
    expect((html.match(/<button/g) ?? []).length).toBe(4);
    expect(html).toContain('aria-pressed="true"');
  });

  it("renders nothing without images", () => {
    expect(renderToStaticMarkup(<ProductGallery images={[]} />)).toBe("");
  });
});

describe("ProductDetails", () => {
  it("shows the description (AC7) and every specification (AC9)", () => {
    const html = renderToStaticMarkup(
      <ProductDetails
        description="A double-walled flask."
        specifications={[{ name: "Capacity", value: "1 litre" }]}
      />,
    );
    expect(html).toContain("A double-walled flask.");
    expect(html).toContain('<th scope="row">Capacity</th><td>1 litre</td>');
  });
});

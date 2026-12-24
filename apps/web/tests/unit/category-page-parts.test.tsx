import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Breadcrumb } from "@/components/category/Breadcrumb";
import { CategoryEmptyState } from "@/components/category/CategoryEmptyState";
import { CategoryListingView } from "@/components/category/CategoryListingView";
import { ProductCard } from "@/components/category/ProductCard";
import { SubcategoryChips } from "@/components/category/SubcategoryChips";
import { listing, products } from "./fixtures";

describe("ProductCard", () => {
  it("shows name, seller and the price in INR", () => {
    const html = renderToStaticMarkup(<ProductCard product={products(1)[0]} />);
    expect(html).toContain("Product 1");
    expect(html).toContain("Sharma Mobiles");
    expect(html).toContain("16,999");
  });
});

describe("CategoryListingView", () => {
  it("renders the 24 products of a full page as cards", () => {
    const html = renderToStaticMarkup(<CategoryListingView listing={listing("phones", "Phones", 31)} browse={{ slug: "electronics", name: "Electronics" }} />);
    expect(html.match(/class="card/g)).toHaveLength(24);
    expect(html).toContain("31 products");
  });

  it("shows the empty state instead of a grid when there are no products", () => {
    const html = renderToStaticMarkup(<CategoryListingView listing={listing("garden", "Garden", 0)} browse={{ slug: "electronics", name: "Electronics" }} />);
    expect(html).toContain("No products in Garden yet");
    expect(html).not.toContain("Next page");
  });
});

describe("CategoryEmptyState", () => {
  const html = renderToStaticMarkup(<CategoryEmptyState name="Garden" browse={{ slug: "electronics", name: "Electronics" }} />);
  it("says the category is empty and offers one primary action", () => {
    expect(html).toContain("No products in Garden yet");
    expect(html).toContain("Sellers haven&#x27;t listed anything here.");
    expect(html.match(/btn-primary/g)).toHaveLength(1);
    expect(html).toContain('href="/categories/electronics"');
    expect(html).toContain("Browse Electronics");
  });
});

describe("SubcategoryChips", () => {
  it("links each subcategory", () => {
    const html = renderToStaticMarkup(
      <SubcategoryChips subcategories={[{ slug: "phones", name: "Phones" }, { slug: "audio", name: "Audio" }]} />,
    );
    expect(html).toContain('href="/categories/phones"');
    expect(html).toContain('href="/categories/audio"');
  });

  it("renders nothing for a leaf", () => {
    expect(renderToStaticMarkup(<SubcategoryChips subcategories={[]} />)).toBe("");
  });
});

describe("Breadcrumb", () => {
  it("links the parent and marks the current page", () => {
    const html = renderToStaticMarkup(<Breadcrumb category={{ slug: "phones", name: "Phones", parent: { slug: "electronics", name: "Electronics" } }} />);
    expect(html).toContain('href="/categories/electronics"');
    expect(html).toContain('aria-current="page"');
  });
});

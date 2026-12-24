import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CategoryNav } from "@/components/category/CategoryNav";
import { tree } from "./fixtures";

describe("CategoryNav", () => {
  const html = renderToStaticMarkup(<CategoryNav categories={tree} currentSlug="phones" />);
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

  it("links every category of the set, including the one without products, and no others", () => {
    expect(html).toContain('href="/categories/garden"');
    expect(hrefs.sort()).toEqual(
      [
        "electronics", "phones", "laptops", "audio", "home-kitchen", "cookware", "furniture", "books", "garden", "toys-games",
      ]
        .map((s) => `/categories/${s}`)
        .sort(),
    );
  });

  it("marks only the current category", () => {
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-current="true"[^>]*>(?:(?!<\/a>).)*Phones/s);
  });

  it("expands the current branch and shows its subcategories", () => {
    expect(html).toMatch(/aria-expanded="true"/);
    expect(html).toContain('href="/categories/laptops"');
    expect(html).toContain('aria-label="Categories"');
  });

  it("keeps other branches collapsed", () => {
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(1);
  });
});

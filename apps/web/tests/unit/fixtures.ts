import type { CategoryListing, CategoryNode, ProductSummary } from "@/lib/commerce-api";

const node = (id: number, slug: string, name: string, children: CategoryNode[] = []): CategoryNode => ({
  id,
  slug,
  name,
  children,
});

export const tree: CategoryNode[] = [
  node(1, "electronics", "Electronics", [
    node(2, "phones", "Phones"),
    node(3, "laptops", "Laptops"),
    node(4, "audio", "Audio"),
  ]),
  node(5, "home-kitchen", "Home & kitchen", [node(6, "cookware", "Cookware"), node(7, "furniture", "Furniture")]),
  node(8, "books", "Books"),
  node(9, "garden", "Garden"),
  node(10, "toys-games", "Toys & games"),
];

export const products = (n: number): ProductSummary[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `Product ${i + 1}`,
    priceMinor: 1699900,
    currency: "INR",
    sellerName: "Sharma Mobiles",
  }));

export function listing(slug: string, name: string, count: number, overrides: Partial<CategoryListing> = {}): CategoryListing {
  const totalPages = Math.ceil(count / 24);
  return {
    category: { slug, name, parent: null },
    subcategories: [],
    products: products(Math.min(count, 24)),
    page: 1,
    pageSize: 24,
    total: count,
    totalPages,
    hasNext: 1 < totalPages,
    hasPrevious: false,
    ...overrides,
  };
}

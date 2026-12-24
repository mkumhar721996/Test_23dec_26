// Server-side client for the Commerce API (ADR-0001: the Web App reaches data only through it).
// Base URL: COMMERCE_API_URL, default http://localhost:3001.

export interface CategoryNode {
  id: number;
  slug: string;
  name: string;
  children: CategoryNode[];
}

export interface CategoryChoice {
  id: number;
  slug: string;
  label: string;
}

export interface ProductSummary {
  id: number;
  name: string;
  priceMinor: number;
  currency: string;
  sellerName: string;
}

export interface CategoryListing {
  category: { slug: string; name: string; parent: { slug: string; name: string } | null };
  subcategories: { slug: string; name: string }[];
  products: ProductSummary[];
  page: number;
  pageSize: 24;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface NewProductInput {
  name: string;
  priceMinor: number;
  sellerName: string;
  categorySlug: string;
}

export type CreateProductResult =
  | { ok: true; id: number; categoryPath: string }
  | { ok: false; field: string; message: string };

const baseUrl = () => process.env.COMMERCE_API_URL ?? "http://localhost:3001";

async function get<T>(path: string): Promise<Response & { json(): Promise<T> }> {
  return fetch(`${baseUrl()}${path}`, { cache: "no-store" });
}

export async function getCategories(): Promise<{ categories: CategoryNode[]; choices: CategoryChoice[] }> {
  const res = await get<{ categories: CategoryNode[]; choices: CategoryChoice[] }>("/categories");
  if (!res.ok) throw new Error(`Commerce API answered ${res.status} for /categories`);
  return res.json();
}

/** Resolves to null when the category is not in the platform set. */
export async function getCategoryListing(slug: string, page: number): Promise<CategoryListing | null> {
  const res = await get<CategoryListing>(`/categories/${encodeURIComponent(slug)}/products?page=${page}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Commerce API answered ${res.status} for category ${slug}`);
  return res.json();
}

export async function createProduct(input: NewProductInput): Promise<CreateProductResult> {
  const res = await fetch(`${baseUrl()}/products`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true, id: body.id, categoryPath: body.categoryPath };
  if (res.status === 400 || res.status === 422) {
    return { ok: false, field: body.field ?? "form", message: body.message ?? "Listing not saved. Check the form and try again." };
  }
  throw new Error(`Commerce API answered ${res.status} for POST /products`);
}

import type { ProductPageDto } from "./product-page";

export async function fetchProductPage(productId: string): Promise<ProductPageDto | null> {
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:3000";
  const res = await fetch(`${base}/products/${encodeURIComponent(productId)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Product request failed with status ${res.status}`);
  return (await res.json()) as ProductPageDto;
}

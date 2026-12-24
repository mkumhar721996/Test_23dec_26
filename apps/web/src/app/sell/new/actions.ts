"use server";

import { createProduct } from "@/lib/commerce-api";

export interface ListProductState {
  error?: { field: string; message: string };
  saved?: { categoryPath: string };
}

export async function listProduct(_previous: ListProductState, formData: FormData): Promise<ListProductState> {
  const price = String(formData.get("price") ?? "").trim();
  const priceMinor = /^\d+(\.\d{1,2})?$/.test(price) ? Math.round(Number(price) * 100) : Number.NaN;
  try {
    const result = await createProduct({
      name: String(formData.get("name") ?? ""),
      sellerName: String(formData.get("sellerName") ?? ""),
      priceMinor,
      categorySlug: String(formData.get("categorySlug") ?? ""),
    });
    return result.ok
      ? { saved: { categoryPath: result.categoryPath } }
      : { error: { field: result.field, message: result.message } };
  } catch {
    return { error: { field: "form", message: "We couldn't reach the catalogue. Check your connection and try again." } };
  }
}

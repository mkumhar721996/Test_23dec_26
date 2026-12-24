import { redirect } from "next/navigation";
import { getCategories } from "@/lib/commerce-api";

export const dynamic = "force-dynamic";

export default async function CategoriesIndex() {
  const { categories } = await getCategories();
  redirect(`/categories/${categories[0]?.slug ?? ""}`);
}

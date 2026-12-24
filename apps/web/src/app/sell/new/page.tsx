import { ListProductForm } from "@/components/sell/ListProductForm";
import { getCategories } from "@/lib/commerce-api";
import "../../categories/category.css";

export const dynamic = "force-dynamic";

export default async function NewListingPage() {
  const { choices } = await getCategories();
  return <ListProductForm choices={choices} />;
}

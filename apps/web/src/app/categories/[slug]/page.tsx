import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/category/Breadcrumb";
import { CategoryListingView } from "@/components/category/CategoryListingView";
import { CategoryNav } from "@/components/category/CategoryNav";
import { getCategories, getCategoryListing } from "@/lib/commerce-api";
import { parsePage } from "@/lib/pager";
import "../category.css";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { page } = await searchParams;
  const [{ categories }, listing] = await Promise.all([getCategories(), getCategoryListing(slug, parsePage(page))]);
  if (!listing) notFound();

  const browse = categories.find((c) => c.slug !== slug) ?? categories[0];
  return (
    <div className="container stack-lg">
      <Breadcrumb category={listing.category} />
      <div className="cat-layout">
        <CategoryNav categories={categories} currentSlug={slug} />
        <main className="stack-lg">
          <CategoryListingView listing={listing} browse={{ slug: browse.slug, name: browse.name }} />
        </main>
      </div>
    </div>
  );
}

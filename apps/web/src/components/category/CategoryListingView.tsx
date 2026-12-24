import type { CategoryListing } from "@/lib/commerce-api";
import { CategoryEmptyState } from "./CategoryEmptyState";
import { Pager } from "./Pager";
import { ProductCard } from "./ProductCard";
import { SubcategoryChips } from "./SubcategoryChips";

interface Props {
  listing: CategoryListing;
  /** Where the empty state sends the buyer: a category of the platform set other than this one. */
  browse: { slug: string; name: string };
}

export function CategoryListingView({ listing, browse }: Props) {
  const { category, subcategories, products, total } = listing;
  return (
    <section className="stack">
      <div className="head-row">
        <h1 className="page-title">{category.name}</h1>
        {total > 0 && (
          <span className="text-muted">
            {total} {total === 1 ? "product" : "products"}
          </span>
        )}
      </div>
      <SubcategoryChips subcategories={subcategories} />
      {total === 0 ? (
        <CategoryEmptyState name={category.name} browse={browse} />
      ) : (
        <>
          <div className="grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <Pager listing={listing} />
        </>
      )}
    </section>
  );
}

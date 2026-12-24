import Link from "next/link";
import type { CategoryListing } from "@/lib/commerce-api";

export function Breadcrumb({ category }: { category: CategoryListing["category"] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {category.parent && (
        <>
          <Link href={`/categories/${category.parent.slug}`}>{category.parent.name}</Link>
          <span aria-hidden="true">/</span>
        </>
      )}
      <span aria-current="page">{category.name}</span>
    </nav>
  );
}

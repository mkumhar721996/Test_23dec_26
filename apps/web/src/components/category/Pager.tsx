import Link from "next/link";
import type { CategoryListing } from "@/lib/commerce-api";
import { pageHref } from "@/lib/pager";

export function Pager({ listing }: { listing: CategoryListing }) {
  const { category, page, totalPages, total, hasNext, hasPrevious } = listing;
  if (totalPages <= 1) {
    return total === listing.pageSize ? (
      <p className="text-sm text-muted">Showing all {total} products. No next page.</p>
    ) : null;
  }
  return (
    <div className="pager" aria-label="Pagination" role="group">
      {hasPrevious ? (
        <Link className="btn btn-secondary" href={pageHref(category.slug, page - 1)} rel="prev">
          Previous page
        </Link>
      ) : (
        <span className="btn btn-secondary" aria-disabled="true">Previous page</span>
      )}
      <span className="text-sm text-muted">
        Page {page} of {totalPages}
      </span>
      {hasNext ? (
        <Link className="btn btn-primary" href={pageHref(category.slug, page + 1)} rel="next">
          Next page
        </Link>
      ) : (
        <span className="btn btn-primary" aria-disabled="true">Next page</span>
      )}
    </div>
  );
}

import Link from "next/link";

export function CategoryEmptyState({ name, browse }: { name: string; browse: { slug: string; name: string } }) {
  return (
    <div className="empty-state">
      <h2 className="text-lg">No products in {name} yet</h2>
      <p className="text-muted">Sellers haven&apos;t listed anything here. Try another category or check back soon.</p>
      <Link className="btn btn-primary" href={`/categories/${browse.slug}`}>
        Browse {browse.name}
      </Link>
    </div>
  );
}

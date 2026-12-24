import Link from "next/link";

export function SubcategoryChips({ subcategories }: { subcategories: { slug: string; name: string }[] }) {
  if (subcategories.length === 0) return null;
  return (
    <div className="stack-sm">
      <h2 className="text-lg">Subcategories</h2>
      <div className="sub-chips">
        {subcategories.map((sub) => (
          <Link key={sub.slug} href={`/categories/${sub.slug}`}>
            {sub.name}
          </Link>
        ))}
      </div>
    </div>
  );
}

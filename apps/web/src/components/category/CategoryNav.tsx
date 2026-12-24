import Link from "next/link";
import type { CategoryNode } from "@/lib/commerce-api";

interface Props {
  categories: CategoryNode[];
  currentSlug: string;
}

const isInBranch = (node: CategoryNode, slug: string) =>
  node.slug === slug || node.children.some((child) => child.slug === slug);

export function CategoryNav({ categories, currentSlug }: Props) {
  return (
    <nav className="cat-nav" aria-label="Categories">
      <p className="text-sm text-muted">Categories</p>
      <ul>
        {categories.map((node) => {
          const expanded = isInBranch(node, currentSlug);
          return (
            <li key={node.slug}>
              <Link
                href={`/categories/${node.slug}`}
                aria-current={node.slug === currentSlug ? "true" : undefined}
                aria-expanded={node.children.length > 0 ? expanded : undefined}
              >
                <span>{node.name}</span>
              </Link>
              {node.children.length > 0 && (
                <ul className="sub" hidden={!expanded}>
                  {node.children.map((child) => (
                    <li key={child.slug}>
                      <Link href={`/categories/${child.slug}`} aria-current={child.slug === currentSlug ? "true" : undefined}>
                        <span>{child.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

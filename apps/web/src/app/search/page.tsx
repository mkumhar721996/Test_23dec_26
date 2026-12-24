import { ProductResultCard } from "@/components/product-result-card";
import { SearchEmptyState } from "@/components/search-empty-state";
import { SearchForm } from "@/components/search-form";
import { fetchSearch } from "@/lib/search-api";
import { viewState } from "@/lib/search-view";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const term = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const res = term ? await fetchSearch(term) : null;
  const state = res ? viewState(res, term) : null;

  return (
    <main className="container search-page stack-lg">
      <SearchForm term={term} />
      {res && state === "default" && (
        <section className="stack" aria-labelledby="h-default">
          <h1 id="h-default" className="text-lg">
            {res.total} {res.total === 1 ? "product" : "products"} for “{term}”
          </h1>
          <p className="text-sm text-muted" role="status">
            Matches are in the product name or description.
          </p>
          <div className="grid">
            {res.results.map((product) => (
              <ProductResultCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}
      {res && state !== "default" && <SearchEmptyState term={term} suggestions={res.suggestions} />}
    </main>
  );
}

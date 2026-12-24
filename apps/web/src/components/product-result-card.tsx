import type { SearchResult } from "@/lib/search-api";
import { formatPrice } from "@/lib/search-view";

export function ProductResultCard({ product }: { product: SearchResult }) {
  return (
    <article className="card stack">
      <div className="thumb" aria-hidden="true" />
      <a href={`/products/${encodeURIComponent(product.id)}`} className="product-title">
        {product.name}
      </a>
      <p className="text-sm text-muted">{product.description}</p>
      <div className="cluster">
        <span className="font-bold">{formatPrice(product.price, product.currency)}</span>
        <span className="badge">{product.matchedIn === "name" ? "Name match" : "Description match"}</span>
      </div>
    </article>
  );
}

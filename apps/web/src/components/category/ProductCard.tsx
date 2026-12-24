import type { ProductSummary } from "@/lib/commerce-api";

export function formatPrice(priceMinor: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(priceMinor / 100);
}

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <article className="card stack-sm">
      <div className="thumb" aria-hidden="true" />
      <h3 className="name">{product.name}</h3>
      <span className="text-sm text-muted">{product.sellerName}</span>
      <span className="price">{formatPrice(product.priceMinor, product.currency)}</span>
    </article>
  );
}

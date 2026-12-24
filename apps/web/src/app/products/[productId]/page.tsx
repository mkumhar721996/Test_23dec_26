import { notFound } from "next/navigation";
import { OfferPicker } from "@/components/offer-picker";
import { ProductDetails } from "@/components/product-details";
import { ProductGallery } from "@/components/product-gallery";
import { fetchProductPage } from "@/lib/products-api";
import "./product-page.css";

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  const page = await fetchProductPage(productId);
  if (!page) notFound();
  const { product, offers, selectedOfferId } = page;

  return (
    <main className="container pp stack-lg">
      <OfferPicker
        productName={product.name}
        gallery={<ProductGallery images={product.images} />}
        offers={offers}
        initialSelectedId={selectedOfferId}
      />
      <ProductDetails description={product.description} specifications={product.specifications} />
    </main>
  );
}

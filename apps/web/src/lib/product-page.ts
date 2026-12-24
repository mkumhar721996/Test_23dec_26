/** Shape of the Commerce API's `GET /products/:productId` answer. */
export interface OfferDto {
  id: string;
  sellerName: string;
  price: number;
  currency: string;
  inStock: boolean;
  deliveryNote: string | null;
}

export interface ProductPageDto {
  product: {
    id: string;
    name: string;
    description: string;
    images: { url: string; alt: string }[];
    specifications: { name: string; value: string }[];
  };
  offers: OfferDto[];
  selectedOfferId: string | null;
}

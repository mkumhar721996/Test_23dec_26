export interface ProductDetails {
  id: string;
  name: string;
  description: string;
  images: { url: string; alt: string }[];
  specifications: { name: string; value: string }[];
}

export interface OfferDto {
  id: string;
  sellerName: string;
  price: number;
  currency: string;
  inStock: boolean;
  deliveryNote: string | null;
}

/** What the repository returns: the product and its offers in listed order. */
export interface ProductRecord {
  product: ProductDetails;
  offers: OfferDto[];
}

export interface ProductPageDto extends ProductRecord {
  selectedOfferId: string | null;
}

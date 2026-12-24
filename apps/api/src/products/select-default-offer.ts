export interface OfferLike {
  id: string;
  price: number;
  inStock: boolean;
}

/** Lowest-priced in-stock offer; strict `<` keeps the first listed on a tie. */
export function selectDefaultOffer(offers: readonly OfferLike[]): string | null {
  let best: OfferLike | null = null;
  for (const offer of offers) {
    if (offer.inStock && (best === null || offer.price < best.price)) best = offer;
  }
  return best?.id ?? null;
}

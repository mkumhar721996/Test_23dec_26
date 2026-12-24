"use client";

import { useState, type ReactNode } from "react";
import { formatPrice } from "@/lib/format-price";
import type { OfferDto } from "@/lib/product-page";

interface OfferPickerProps {
  productName: string;
  gallery: ReactNode;
  offers: OfferDto[];
  initialSelectedId: string | null;
}

/** Holds the buyer's current selection; the price block and seller line follow it. */
export function OfferPicker({ productName, gallery, offers, initialSelectedId }: OfferPickerProps) {
  const [selectedId, setSelectedId] = useState(initialSelectedId);
  const selected = offers.find((o) => o.id === selectedId) ?? null;
  const inStockPrices = offers.filter((o) => o.inStock).map((o) => o.price);
  const lowestPrice = inStockPrices.length ? Math.min(...inStockPrices) : null;

  return (
    <>
      <div className="pp-top">
        {gallery}
        <div className="stack buy">
          <h1>{productName}</h1>
          {offers.length === 0 ? (
            <div className="empty-state stack">
              <h2>No seller offers this product right now</h2>
              <p>Product details are below. Check back later or find something similar.</p>
            </div>
          ) : selected ? (
            <div className="stack">
              <div>
                <span className="text-sm text-muted">Price from the selected offer</span>
                <div className="price" aria-live="polite" id="price">
                  {formatPrice(selected.price, selected.currency)}
                </div>
              </div>
              <p className="text-sm" id="sellerline">
                Sold by <strong>{selected.sellerName}</strong>
              </p>
            </div>
          ) : (
            <div className="alert" role="status">
              Every seller is out of stock right now. Check back later.
            </div>
          )}
        </div>
      </div>
      {offers.length > 0 && (
        <form onSubmit={(e) => e.preventDefault()}>
          <fieldset className="offers">
            <legend>
              {offers.length} offers from {offers.length} sellers
            </legend>
            {offers.map((offer) => {
              const isSelected = offer.id === selectedId;
              return (
                <label key={offer.id} className={offer.inStock ? "offer" : "offer is-oos"}>
                  <input
                    type="radio"
                    name="offer"
                    value={offer.id}
                    checked={isSelected}
                    disabled={!offer.inStock}
                    onChange={() => setSelectedId(offer.id)}
                  />
                  <span className="stack offer-body">
                    <span className="offer-seller">{offer.sellerName}</span>
                    {offer.deliveryNote && <span className="text-sm text-muted">{offer.deliveryNote}</span>}
                    <span className="cluster">
                      {isSelected && <span className="badge">Selected</span>}
                      {isSelected && offer.price === lowestPrice && <span className="badge">Lowest price</span>}
                      {!offer.inStock && <span className="badge">Out of stock</span>}
                    </span>
                  </span>
                  <span className="offer-price">{formatPrice(offer.price, offer.currency)}</span>
                </label>
              );
            })}
          </fieldset>
        </form>
      )}
    </>
  );
}

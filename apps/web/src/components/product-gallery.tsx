"use client";

import { useState } from "react";

interface ProductGalleryProps {
  images: { url: string; alt: string }[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) return null;
  const main = images[index];

  return (
    <div className="stack">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="thumb" src={main.url} alt={main.alt} />
      <div className="gal-row" role="group" aria-label="Product images">
        {images.map((image, i) => (
          <button
            key={image.url}
            type="button"
            className="gal-btn"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {image.alt}
          </button>
        ))}
      </div>
    </div>
  );
}

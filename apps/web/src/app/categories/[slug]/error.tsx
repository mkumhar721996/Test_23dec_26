"use client";

import { useParams } from "next/navigation";
import "../category.css";

export default function CategoryError({ reset }: { error: Error; reset: () => void }) {
  const { slug } = useParams<{ slug: string }>();
  return (
    <div className="container stack-lg">
      <h1 className="page-title">{slug}</h1>
      <div className="alert alert-danger" role="alert">
        <strong>We couldn&apos;t load {slug}.</strong> Check your connection and try again.
        <div className="alert-actions">
          <button className="btn btn-secondary" type="button" onClick={reset}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

export default function ProductError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container stack">
      <div className="alert alert-danger" role="alert">
        <strong>This product didn’t load.</strong> We couldn’t reach the catalogue, so no details or offers are shown.
        Try again.
      </div>
      <div>
        <button type="button" className="btn btn-primary" onClick={() => reset()}>
          Retry loading product
        </button>
      </div>
    </main>
  );
}

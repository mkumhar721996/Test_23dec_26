"use client";

export default function SearchError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container search-page stack-lg">
      <section className="stack">
        <div className="alert" role="alert">
          <strong>Search didn’t finish.</strong> We couldn’t reach the catalogue. Try again.
        </div>
        <div>
          <button className="btn btn-primary" type="button" onClick={() => reset()}>
            Retry search
          </button>
        </div>
      </section>
    </main>
  );
}

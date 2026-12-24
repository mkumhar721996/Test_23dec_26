import "../category.css";

export default function Loading() {
  return (
    <div className="container stack-lg">
      <section className="stack">
        <h1 className="page-title">Loading category</h1>
        <p className="text-sm text-muted" role="status">
          Opening the category. This takes under 3 seconds.
        </p>
        <div className="grid">
          {[0, 1, 2].map((i) => (
            <div className="card stack-sm" key={i}>
              <div className="skeleton thumb-skeleton" />
              <div className="skeleton" />
              <div className="skeleton skeleton-short" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

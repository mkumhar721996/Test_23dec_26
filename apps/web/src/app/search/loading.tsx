export default function Loading() {
  return (
    <main className="container search-page stack-lg">
      <section className="stack" aria-busy="true" aria-label="Loading results">
        <div className="skeleton" style={{ width: "40%" }} />
        <div className="grid">
          <div className="skeleton sk-card" />
          <div className="skeleton sk-card" />
          <div className="skeleton sk-card" />
        </div>
      </section>
    </main>
  );
}

import "./product-page.css";

export default function Loading() {
  return (
    <main className="container pp stack-lg" aria-busy="true" aria-label="Loading product">
      <div className="pp-top">
        <div className="skeleton sk-img" />
        <div className="stack">
          <div className="skeleton" style={{ width: "80%" }} />
          <div className="skeleton" style={{ width: "30%" }} />
          <div className="skeleton sk-row" />
        </div>
      </div>
      <div className="stack">
        <div className="skeleton sk-row" />
        <div className="skeleton sk-row" />
        <div className="skeleton sk-row" />
      </div>
    </main>
  );
}

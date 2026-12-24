export function SearchForm({ term }: { term: string }) {
  return (
    <form className="search-form" role="search" aria-label="Search products" method="get" action="/search">
      <div className="field">
        <label htmlFor="q">Search products</label>
        <input id="q" name="q" className="input" type="search" lang="hi" autoComplete="off" defaultValue={term} />
      </div>
      <button className="btn btn-primary" type="submit">
        Search
      </button>
    </form>
  );
}

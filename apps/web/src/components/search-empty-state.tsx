export function SearchEmptyState({ term, suggestions }: { term: string; suggestions: string[] }) {
  const href = (suggestion: string) => `/search?q=${encodeURIComponent(suggestion)}`;
  return (
    <section className="stack" aria-labelledby="h-empty">
      <div className="empty-state stack">
        <h1 id="h-empty" className="text-lg">
          No products found for “{term}”
        </h1>
        {suggestions.length > 0 ? (
          <>
            <p>Check the spelling and try again, or use fewer words.</p>
            <p className="text-sm text-muted">Did you mean:</p>
            <div className="suggest">
              {suggestions.map((suggestion) => (
                <a key={suggestion} className="chip" href={href(suggestion)}>
                  {suggestion}
                </a>
              ))}
            </div>
            <a className="btn btn-primary" href={href(suggestions[0])}>
              Search “{suggestions[0]}”
            </a>
          </>
        ) : (
          <>
            <p>Search works in Hindi only. Check the spelling, or type your search in Hindi.</p>
            <a className="btn btn-primary" href="#q">
              Search in Hindi
            </a>
          </>
        )}
      </div>
    </section>
  );
}

export interface SearchResult {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: "INR";
  matchedIn: "name" | "description";
}

export interface SearchResponse {
  query: string;
  total: number;
  results: SearchResult[];
  suggestions: string[];
}

export class SearchUnavailableError extends Error {
  constructor() {
    super("Search is unavailable");
    this.name = "SearchUnavailableError";
  }
}

const SEARCH_TIMEOUT_MS = 2000;

export async function fetchSearch(term: string, fetchImpl: typeof fetch = fetch): Promise<SearchResponse> {
  const base = process.env.API_BASE_URL ?? "http://127.0.0.1:3001";
  try {
    const res = await fetchImpl(`${base}/search?q=${encodeURIComponent(term)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new SearchUnavailableError();
    return (await res.json()) as SearchResponse;
  } catch {
    throw new SearchUnavailableError();
  }
}

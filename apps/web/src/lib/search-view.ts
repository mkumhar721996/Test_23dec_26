import type { SearchResponse } from "./search-api";

export type SearchViewState = "default" | "empty" | "no-match";

export function viewState(res: SearchResponse, _term: string): SearchViewState {
  if (res.results.length > 0) return "default";
  return res.suggestions.length > 0 ? "empty" : "no-match";
}

export function isHindi(term: string): boolean {
  return /[ऀ-ॿ]/.test(term);
}

export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat("hi-IN", { style: "currency", currency }).format(price);
}

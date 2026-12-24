export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: 'INR';
}

export interface SearchResult extends Product {
  matchedIn: 'name' | 'description';
}

export interface SearchResponse {
  query: string;
  total: number;
  results: SearchResult[];
  suggestions: string[];
}

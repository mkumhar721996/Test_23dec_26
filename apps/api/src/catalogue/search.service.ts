import { Inject, Injectable } from '@nestjs/common';
import { CATALOGUE_REPOSITORY, CatalogueRepository } from './catalogue.repository';
import { editDistance } from './edit-distance';
import { Product, SearchResponse, SearchResult } from './product';

const MAX_SUGGESTIONS = 3;

const normalise = (text: string): string => text.normalize('NFC').toLowerCase();

@Injectable()
export class SearchService {
  constructor(@Inject(CATALOGUE_REPOSITORY) private readonly repository: CatalogueRepository) {}

  async search(rawTerm: string): Promise<SearchResponse> {
    const query = rawTerm.trim().normalize('NFC');
    if (!query) return { query: '', total: 0, results: [], suggestions: [] };

    const needle = query.toLowerCase();
    const products = await this.repository.listProducts();
    const results: SearchResult[] = [];
    for (const product of products) {
      if (normalise(product.name).includes(needle)) {
        results.push({ ...product, matchedIn: 'name' });
      } else if (normalise(product.description).includes(needle)) {
        results.push({ ...product, matchedIn: 'description' });
      }
    }

    const suggestions = results.length === 0 ? this.suggest(needle, products) : [];
    return { query, total: results.length, results, suggestions };
  }

  private suggest(needle: string, products: Product[]): string[] {
    const found = new Set<string>();
    for (const { name } of products) {
      for (const candidate of [name, ...name.split(/\s+/)]) {
        if (editDistance(needle, normalise(candidate)) === 1) found.add(candidate);
      }
      if (found.size >= MAX_SUGGESTIONS) break;
    }
    return [...found].slice(0, MAX_SUGGESTIONS);
  }
}

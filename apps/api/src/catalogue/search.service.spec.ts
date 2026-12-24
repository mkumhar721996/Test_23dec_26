import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { CatalogueRepository } from './catalogue.repository';
import { InMemoryCatalogueRepository } from './in-memory-catalogue.repository';
import { Product } from './product';
import { SearchService } from './search.service';

const service = new SearchService(new InMemoryCatalogueRepository());

describe('SearchService', () => {
  it('lists a product whose name contains the term (AC1)', async () => {
    const res = await service.search('चाय');
    expect(res.results.map((r) => r.name)).toContain('असम चाय पत्ती 500 ग्राम');
    expect(res.results.find((r) => r.name.startsWith('असम'))!.matchedIn).toBe('name');
  });

  it('lists a product whose description alone contains the term (AC2)', async () => {
    const res = await service.search('चाय');
    const cup = res.results.find((r) => r.name === 'स्टील का कप सेट')!;
    expect(cup.matchedIn).toBe('description');
  });

  it('omits a product with the term in neither field (AC3)', async () => {
    const res = await service.search('चाय');
    expect(res.results.map((r) => r.name)).not.toContain('स्टील की प्लेट');
    expect(res.total).toBe(res.results.length);
  });

  it('trims the term and returns an empty response for a blank term', async () => {
    expect(await service.search('   ')).toEqual({ query: '', total: 0, results: [], suggestions: [] });
    expect((await service.search('  चाय ')).query).toBe('चाय');
  });

  it('returns a well-formed empty response for a misspelt term (AC4)', async () => {
    expect(await service.search('चयः')).toMatchObject({ total: 0, results: [] });
  });

  it('suggests a name exactly one edit away, and not two (AC5)', async () => {
    expect((await service.search('चाए')).suggestions).toContain('चाय');
    expect((await service.search('चएए')).suggestions).not.toContain('चाय');
  });

  it('gives no suggestions when there are matches', async () => {
    expect((await service.search('चाय')).suggestions).toEqual([]);
  });

  it('shows the empty state for a term in another language (AC8)', async () => {
    expect(await service.search('green tea')).toMatchObject({ total: 0, suggestions: [] });
  });

  it('answers within 2 seconds over 10,000 products (AC7)', async () => {
    const products: Product[] = Array.from({ length: 10_000 }, (_, i) => ({
      id: `p${i}`,
      name: `उत्पाद ${i}`,
      description: i % 100 === 0 ? 'चाय का स्वाद' : 'सामान्य विवरण',
      price: 100,
      currency: 'INR',
    }));
    const repo: CatalogueRepository = { listProducts: async () => products };
    const start = performance.now();
    const res = await new SearchService(repo).search('चाय');
    const elapsedMs = performance.now() - start;
    expect(res.total).toBe(100);
    expect(elapsedMs).toBeLessThan(2000);
  });
});

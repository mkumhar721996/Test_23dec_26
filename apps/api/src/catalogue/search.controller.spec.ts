import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { CATALOGUE_REPOSITORY } from './catalogue.repository';
import { InMemoryCatalogueRepository } from './in-memory-catalogue.repository';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

async function controller(): Promise<SearchController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [SearchController],
    providers: [SearchService, { provide: CATALOGUE_REPOSITORY, useClass: InMemoryCatalogueRepository }],
  }).compile();
  return moduleRef.get(SearchController);
}

describe('SearchController', () => {
  it('returns a well-formed empty response when nothing matches (AC4)', async () => {
    expect(await (await controller()).search('चयः')).toMatchObject({ query: 'चयः', total: 0, results: [] });
  });

  it('treats a missing q as an empty term', async () => {
    expect(await (await controller()).search(undefined)).toEqual({ query: '', total: 0, results: [], suggestions: [] });
  });

  it('lists matches', async () => {
    expect((await (await controller()).search('चाय')).total).toBeGreaterThan(0);
  });
});

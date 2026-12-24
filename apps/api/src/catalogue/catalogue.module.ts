import { Module } from '@nestjs/common';
import { CATALOGUE_REPOSITORY } from './catalogue.repository';
import { InMemoryCatalogueRepository } from './in-memory-catalogue.repository';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';

@Module({
  controllers: [SearchController],
  providers: [SearchService, { provide: CATALOGUE_REPOSITORY, useClass: InMemoryCatalogueRepository }],
})
export class CatalogueModule {}

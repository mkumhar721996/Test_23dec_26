import { Controller, Get, Inject, Query } from '@nestjs/common';
import { SearchResponse } from './product';
import { SearchService } from './search.service';

@Controller('search')
export class SearchController {
  constructor(@Inject(SearchService) private readonly searchService: SearchService) {}

  @Get()
  search(@Query('q') q?: string): Promise<SearchResponse> {
    return this.searchService.search(typeof q === 'string' ? q : '');
  }
}

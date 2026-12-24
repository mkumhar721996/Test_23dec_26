import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { CategoryListingService, type CategoryListing } from './category-listing.service';

@Controller('categories')
export class CategoryListingController {
  constructor(@Inject(CategoryListingService) private readonly listings: CategoryListingService) {}

  @Get(':slug/products')
  listing(@Param('slug') slug: string, @Query('page') page?: string): Promise<CategoryListing> {
    return this.listings.listing(slug, Number(page ?? 1));
  }
}

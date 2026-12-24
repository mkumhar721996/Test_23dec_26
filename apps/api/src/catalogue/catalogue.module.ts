import { Module } from '@nestjs/common';
import { DbModule } from '../db/db.module';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { CategoryListingController } from './category-listing.controller';
import { CategoryListingService } from './category-listing.service';
import { CATEGORY_REPOSITORY } from './category.repository';
import { PgCatalogueRepository } from './pg-catalogue.repository';
import { PRODUCT_REPOSITORY } from './product.repository';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  imports: [DbModule],
  controllers: [CategoriesController, CategoryListingController, ProductsController],
  providers: [
    PgCatalogueRepository,
    { provide: CATEGORY_REPOSITORY, useExisting: PgCatalogueRepository },
    { provide: PRODUCT_REPOSITORY, useExisting: PgCatalogueRepository },
    CategoriesService,
    CategoryListingService,
    ProductsService,
  ],
})
export class CatalogueModule {}

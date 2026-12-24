import { Module } from '@nestjs/common';
import { Pool } from 'pg';
import { PgProductsRepository } from './pg-products.repository';
import { ProductsController } from './products.controller';
import { PRODUCTS_REPOSITORY } from './products.repository';
import { ProductsService } from './products.service';

@Module({
  controllers: [ProductsController],
  providers: [
    ProductsService,
    {
      provide: PRODUCTS_REPOSITORY,
      useFactory: () => new PgProductsRepository(new Pool({ connectionString: process.env.DATABASE_URL })),
    },
  ],
})
export class ProductsModule {}

import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ProductsService } from './products.service';
import type { ProductPageDto } from './products.types';

@Controller('products')
export class ProductsController {
  constructor(@Inject(ProductsService) private readonly products: ProductsService) {}

  @Get(':productId')
  get(@Param('productId') productId: string): Promise<ProductPageDto> {
    return this.products.getProductPage(productId);
  }
}

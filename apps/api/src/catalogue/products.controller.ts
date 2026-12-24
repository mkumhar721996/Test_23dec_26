import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ProductsService, type CreateProductInput } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(@Inject(ProductsService) private readonly products: ProductsService) {}

  @Post()
  create(@Body() body: CreateProductInput): Promise<{ id: number; categoryPath: string }> {
    return this.products.create(body ?? ({} as CreateProductInput));
  }
}

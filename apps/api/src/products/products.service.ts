import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PRODUCTS_REPOSITORY, ProductsRepository } from './products.repository';
import type { ProductPageDto } from './products.types';
import { selectDefaultOffer } from './select-default-offer';

@Injectable()
export class ProductsService {
  constructor(@Inject(PRODUCTS_REPOSITORY) private readonly products: ProductsRepository) {}

  async getProductPage(productId: string): Promise<ProductPageDto> {
    const record = await this.products.findProduct(productId);
    if (!record) throw new NotFoundException(`Product ${productId} not found`);
    return { ...record, selectedOfferId: selectDefaultOffer(record.offers) };
  }
}

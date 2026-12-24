import { BadRequestException, Inject, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { CATEGORY_REPOSITORY, type CategoryRepository } from './category.repository';
import { PRODUCT_REPOSITORY, type ProductRepository } from './product.repository';

export interface CreateProductInput {
  name: string;
  priceMinor: number;
  sellerName: string;
  categorySlug: string;
}

@Injectable()
export class ProductsService {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}

  async create(input: CreateProductInput): Promise<{ id: number; categoryPath: string }> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const sellerName = typeof input.sellerName === 'string' ? input.sellerName.trim() : '';
    if (!name) throw new BadRequestException({ field: 'name', message: 'Enter a product name.' });
    if (!sellerName) throw new BadRequestException({ field: 'sellerName', message: 'Enter the seller name.' });
    if (!Number.isInteger(input.priceMinor) || input.priceMinor <= 0) {
      throw new BadRequestException({ field: 'price', message: 'Enter a price above zero.' });
    }

    const slug = typeof input.categorySlug === 'string' ? input.categorySlug.trim() : '';
    const category = slug ? await this.categories.findBySlug(slug) : null;
    if (!category) {
      throw new UnprocessableEntityException({
        field: 'category',
        message: `Pick a platform category. "${slug}" isn't one.`,
      });
    }

    const all = await this.categories.findAll();
    const parent = all.find((c) => c.id === category.parentId);
    const record = await this.products.insert({
      name,
      priceMinor: input.priceMinor,
      sellerName,
      categoryId: category.id,
    });
    return { id: record.id, categoryPath: parent ? `${parent.name} / ${category.name}` : category.name };
  }
}

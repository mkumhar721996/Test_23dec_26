import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CATEGORY_REPOSITORY, type CategoryRepository } from './category.repository';
import { PRODUCT_REPOSITORY, type ProductRepository } from './product.repository';

export const PAGE_SIZE = 24;

export interface ProductSummary {
  id: number;
  name: string;
  priceMinor: number;
  currency: string;
  sellerName: string;
}

export interface CategoryListing {
  category: { slug: string; name: string; parent: { slug: string; name: string } | null };
  subcategories: { slug: string; name: string }[];
  products: ProductSummary[];
  page: number;
  pageSize: 24;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

@Injectable()
export class CategoryListingService {
  constructor(
    @Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository,
    @Inject(PRODUCT_REPOSITORY) private readonly products: ProductRepository,
  ) {}

  async listing(slug: string, page: number): Promise<CategoryListing> {
    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException('page must be a positive whole number');
    }
    const all = await this.categories.findAll();
    const category = all.find((c) => c.slug === slug);
    if (!category) throw new NotFoundException(`No category "${slug}"`);

    const parent = all.find((c) => c.id === category.parentId) ?? null;
    const children = all.filter((c) => c.parentId === category.id).sort((a, b) => a.position - b.position || a.id - b.id);
    const ids = [category.id, ...children.map((c) => c.id)];

    const total = await this.products.countByCategories(ids);
    const rows = await this.products.listByCategories(ids, PAGE_SIZE, (page - 1) * PAGE_SIZE);
    const totalPages = Math.ceil(total / PAGE_SIZE);

    return {
      category: {
        slug: category.slug,
        name: category.name,
        parent: parent ? { slug: parent.slug, name: parent.name } : null,
      },
      subcategories: children.map((c) => ({ slug: c.slug, name: c.name })),
      products: rows.map((p) => ({
        id: p.id,
        name: p.name,
        priceMinor: p.priceMinor,
        currency: p.currency,
        sellerName: p.sellerName,
      })),
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    };
  }
}

import type { CategoryRecord, CategoryRepository } from '../src/catalogue/category.repository';
import type { NewProduct, ProductRecord, ProductRepository } from '../src/catalogue/product.repository';

/** The platform set as seeded by migrations/002_seed_categories.sql. */
export const PLATFORM_SET: Array<[slug: string, name: string, parent: string | null]> = [
  ['electronics', 'Electronics', null],
  ['phones', 'Phones', 'electronics'],
  ['laptops', 'Laptops', 'electronics'],
  ['audio', 'Audio', 'electronics'],
  ['home-kitchen', 'Home & kitchen', null],
  ['cookware', 'Cookware', 'home-kitchen'],
  ['furniture', 'Furniture', 'home-kitchen'],
  ['books', 'Books', null],
  ['garden', 'Garden', null],
  ['toys-games', 'Toys & games', null],
];

export class InMemoryCatalogue implements CategoryRepository, ProductRepository {
  categories: CategoryRecord[] = [];
  products: ProductRecord[] = [];

  constructor() {
    PLATFORM_SET.forEach(([slug, name, parent], i) => this.addCategory(slug, name, parent, i));
  }

  addCategory(slug: string, name: string, parent: string | null = null, position = this.categories.length) {
    const parentId = parent ? (this.categories.find((c) => c.slug === parent)?.id ?? null) : null;
    this.categories.push({ id: this.categories.length + 1, slug, name, parentId, position });
  }

  /** Test helper: put `count` products straight into a category. */
  seed(slug: string, count: number): ProductRecord[] {
    const category = this.categories.find((c) => c.slug === slug)!;
    return Array.from({ length: count }, () =>
      this.store({ name: `p${this.products.length + 1}`, priceMinor: 100, sellerName: 's', categoryId: category.id }),
    );
  }

  async findAll() {
    return [...this.categories];
  }

  async findBySlug(slug: string) {
    return this.categories.find((c) => c.slug === slug) ?? null;
  }

  async listByCategories(ids: number[], limit: number, offset: number) {
    return this.products
      .filter((p) => ids.includes(p.categoryId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id)
      .slice(offset, offset + limit);
  }

  async countByCategories(ids: number[]) {
    return this.products.filter((p) => ids.includes(p.categoryId)).length;
  }

  async insert(product: NewProduct) {
    return this.store(product);
  }

  private store(product: NewProduct): ProductRecord {
    const record = {
      ...product,
      id: this.products.length + 1,
      currency: 'INR',
      createdAt: new Date(2026, 0, 1, 0, 0, this.products.length),
    };
    this.products.push(record);
    return record;
  }
}

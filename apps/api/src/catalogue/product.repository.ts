export interface ProductRecord {
  id: number;
  name: string;
  priceMinor: number;
  currency: string;
  sellerName: string;
  categoryId: number;
  createdAt: Date;
}

export interface NewProduct {
  name: string;
  priceMinor: number;
  sellerName: string;
  categoryId: number;
}

export interface ProductRepository {
  /** Products in any of the categories, newest first (created_at desc, id desc). */
  listByCategories(categoryIds: number[], limit: number, offset: number): Promise<ProductRecord[]>;
  countByCategories(categoryIds: number[]): Promise<number>;
  insert(product: NewProduct): Promise<ProductRecord>;
}

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

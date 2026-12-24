import type { ProductRecord } from './products.types';

export const PRODUCTS_REPOSITORY = Symbol('PRODUCTS_REPOSITORY');

export interface ProductsRepository {
  /** The product with its offers in listed order, or null when it does not exist. */
  findProduct(productId: string): Promise<ProductRecord | null>;
}

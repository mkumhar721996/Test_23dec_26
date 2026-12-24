import { Product } from './product';

export const CATALOGUE_REPOSITORY = 'CATALOGUE_REPOSITORY';

export interface CatalogueRepository {
  listProducts(): Promise<Product[]>;
}

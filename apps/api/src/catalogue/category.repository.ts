export interface CategoryRecord {
  id: number;
  slug: string;
  name: string;
  parentId: number | null;
  position: number;
}

export interface CategoryRepository {
  findAll(): Promise<CategoryRecord[]>;
  findBySlug(slug: string): Promise<CategoryRecord | null>;
}

export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

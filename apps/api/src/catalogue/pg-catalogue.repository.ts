import { Inject, Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import { PG_POOL } from '../db/db.module';
import type { CategoryRecord, CategoryRepository } from './category.repository';
import type { NewProduct, ProductRecord, ProductRepository } from './product.repository';

const PRODUCT_COLUMNS =
  'id, name, price_minor as "priceMinor", currency, seller_name as "sellerName", category_id as "categoryId", created_at as "createdAt"';

@Injectable()
export class PgCatalogueRepository implements CategoryRepository, ProductRepository {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async findAll(): Promise<CategoryRecord[]> {
    const { rows } = await this.pool.query<CategoryRecord>(
      'select id, slug, name, parent_id as "parentId", position from categories order by position, id',
    );
    return rows;
  }

  async findBySlug(slug: string): Promise<CategoryRecord | null> {
    const { rows } = await this.pool.query<CategoryRecord>(
      'select id, slug, name, parent_id as "parentId", position from categories where slug = $1',
      [slug],
    );
    return rows[0] ?? null;
  }

  async listByCategories(categoryIds: number[], limit: number, offset: number): Promise<ProductRecord[]> {
    const { rows } = await this.pool.query<ProductRecord>(
      `select ${PRODUCT_COLUMNS} from products where category_id = any($1::int[]) order by created_at desc, id desc limit $2 offset $3`,
      [categoryIds, limit, offset],
    );
    return rows;
  }

  async countByCategories(categoryIds: number[]): Promise<number> {
    const { rows } = await this.pool.query<{ count: string }>(
      'select count(*) as count from products where category_id = any($1::int[])',
      [categoryIds],
    );
    return Number(rows[0].count);
  }

  async insert(product: NewProduct): Promise<ProductRecord> {
    const { rows } = await this.pool.query<ProductRecord>(
      `insert into products (name, price_minor, seller_name, category_id) values ($1, $2, $3, $4) returning ${PRODUCT_COLUMNS}`,
      [product.name, product.priceMinor, product.sellerName, product.categoryId],
    );
    return rows[0];
  }
}

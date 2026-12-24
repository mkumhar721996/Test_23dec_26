import type { Pool } from 'pg';
import type { ProductsRepository } from './products.repository';
import type { OfferDto, ProductRecord } from './products.types';

interface OfferRow {
  id: string;
  seller_name: string;
  price: string;
  currency: string;
  in_stock: boolean;
  delivery_note: string | null;
}

export class PgProductsRepository implements ProductsRepository {
  constructor(private readonly pool: Pool) {}

  async findProduct(productId: string): Promise<ProductRecord | null> {
    const product = await this.pool.query<{ id: string; name: string; description: string }>(
      'SELECT id, name, description FROM products WHERE id = $1',
      [productId],
    );
    if (product.rows.length === 0) return null;
    const [images, specifications, offers] = await Promise.all([
      this.pool.query<{ url: string; alt: string }>(
        'SELECT url, alt FROM product_images WHERE product_id = $1 ORDER BY position, url',
        [productId],
      ),
      this.pool.query<{ name: string; value: string }>(
        'SELECT name, value FROM product_specifications WHERE product_id = $1 ORDER BY position, name',
        [productId],
      ),
      this.pool.query<OfferRow>(
        `SELECT o.id, s.name AS seller_name, o.price, o.currency, o.in_stock, o.delivery_note
         FROM offers o JOIN sellers s ON s.id = o.seller_id
         WHERE o.product_id = $1
         ORDER BY position, o.id`,
        [productId],
      ),
    ]);
    const { id, name, description } = product.rows[0];
    return {
      product: { id, name, description, images: images.rows, specifications: specifications.rows },
      offers: offers.rows.map(toOffer),
    };
  }
}

function toOffer(row: OfferRow): OfferDto {
  return {
    id: row.id,
    sellerName: row.seller_name,
    price: Number(row.price),
    currency: row.currency,
    inStock: row.in_stock,
    deliveryNote: row.delivery_note,
  };
}

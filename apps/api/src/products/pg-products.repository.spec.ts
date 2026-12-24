import { describe, expect, it } from 'vitest';
import { PgProductsRepository } from './pg-products.repository';

function fakePool(productRows: unknown[]) {
  const queries: string[] = [];
  const pool = {
    query: async (text: string) => {
      queries.push(text);
      if (text.includes('FROM products')) return { rows: productRows };
      if (text.includes('FROM product_images')) return { rows: [{ url: '/1.jpg', alt: 'Front view' }] };
      if (text.includes('FROM product_specifications')) {
        return { rows: [{ name: 'Capacity', value: '1 litre' }] };
      }
      return {
        rows: [
          { id: 'a1', seller_name: 'Kaveri Home Store', price: '500.00', currency: 'INR', in_stock: true, delivery_note: null },
          { id: 'a2', seller_name: 'Mehta Traders', price: '450.00', currency: 'INR', in_stock: false, delivery_note: 'Back soon' },
        ],
      };
    },
  };
  return { pool, queries };
}

describe('PgProductsRepository', () => {
  it('maps rows, converting numeric price strings to numbers', async () => {
    const { pool } = fakePool([{ id: 'p1', name: 'Flask', description: 'Steel' }]);
    const found = await new PgProductsRepository(pool as never).findProduct('p1');
    expect(found?.product).toEqual({
      id: 'p1',
      name: 'Flask',
      description: 'Steel',
      images: [{ url: '/1.jpg', alt: 'Front view' }],
      specifications: [{ name: 'Capacity', value: '1 litre' }],
    });
    expect(found?.offers[0].price).toBe(500);
    expect(found?.offers.map((o) => o.id)).toEqual(['a1', 'a2']);
    expect(found?.offers[1]).toMatchObject({ inStock: false, deliveryNote: 'Back soon', sellerName: 'Mehta Traders' });
  });

  it('orders offers by position', async () => {
    const { pool, queries } = fakePool([{ id: 'p1', name: 'Flask', description: 'Steel' }]);
    await new PgProductsRepository(pool as never).findProduct('p1');
    expect(queries.find((q) => q.includes('FROM offers'))).toContain('ORDER BY position');
  });

  it('returns null for a missing product', async () => {
    const { pool } = fakePool([]);
    expect(await new PgProductsRepository(pool as never).findProduct('nope')).toBeNull();
  });
});

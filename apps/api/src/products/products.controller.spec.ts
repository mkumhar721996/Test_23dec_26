import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { ProductsController } from './products.controller';
import { PRODUCTS_REPOSITORY, ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';
import type { ProductRecord } from './products.types';

const record: ProductRecord = {
  product: {
    id: 'p1',
    name: 'Insulated steel flask 1 L',
    description: 'A double-walled stainless steel flask.',
    images: [
      { url: '/1.jpg', alt: 'Front view' },
      { url: '/2.jpg', alt: 'Lid as cup' },
      { url: '/3.jpg', alt: 'Inside wall' },
      { url: '/4.jpg', alt: 'Carry loop' },
    ],
    specifications: [
      { name: 'Capacity', value: '1 litre' },
      { name: 'Material', value: '304 stainless steel' },
    ],
  },
  offers: [
    { id: 'a1', sellerName: 'Kaveri Home Store', price: 500, currency: 'INR', inStock: true, deliveryNote: null },
    { id: 'a2', sellerName: 'Mehta Traders', price: 450, currency: 'INR', inStock: true, deliveryNote: null },
    { id: 'a3', sellerName: 'Urban Kitchenware', price: 520, currency: 'INR', inStock: true, deliveryNote: null },
  ],
};

const fake: ProductsRepository = {
  findProduct: async (id) => (id === 'p1' ? record : null),
};

async function controller(): Promise<ProductsController> {
  const moduleRef = await Test.createTestingModule({
    controllers: [ProductsController],
    providers: [ProductsService, { provide: PRODUCTS_REPOSITORY, useValue: fake }],
  }).compile();
  return moduleRef.get(ProductsController);
}

describe('ProductsController', () => {
  it('lists every seller offer in listed order (AC1)', async () => {
    const page = await (await controller()).get('p1');
    expect(page.offers).toHaveLength(3);
    expect(page.offers.map((o) => o.sellerName)).toEqual([
      'Kaveri Home Store',
      'Mehta Traders',
      'Urban Kitchenware',
    ]);
  });

  it('gives each offer its price (AC2)', async () => {
    const page = await (await controller()).get('p1');
    expect(page.offers.map((o) => o.price)).toEqual([500, 450, 520]);
  });

  it('answers every buyer the same (AC6)', async () => {
    const c = await controller();
    expect(await c.get('p1')).toEqual(await c.get('p1'));
  });

  it('returns description, images and specifications (AC7, AC8, AC9)', async () => {
    const page = await (await controller()).get('p1');
    expect(page.product.description).toBe('A double-walled stainless steel flask.');
    expect(page.product.images).toHaveLength(4);
    expect(page.product.specifications).toContainEqual({ name: 'Capacity', value: '1 litre' });
  });

  it('selects the lowest-priced offer by default (AC3, AC10)', async () => {
    const page = await (await controller()).get('p1');
    expect(page.selectedOfferId).toBe('a2');
  });

  it('throws NotFoundException for an unknown product', async () => {
    await expect((await controller()).get('nope')).rejects.toBeInstanceOf(NotFoundException);
  });
});

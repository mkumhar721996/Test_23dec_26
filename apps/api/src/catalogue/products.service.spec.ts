import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { InMemoryCatalogue } from '../../test/in-memory-catalogue';
import { CategoriesService } from './categories.service';
import { ProductsService } from './products.service';

const valid = { name: 'Redmi Note 13', priceMinor: 1699900, sellerName: 'Sharma Mobiles', categorySlug: 'phones' };

function setup() {
  const fake = new InMemoryCatalogue();
  return { fake, svc: new ProductsService(fake, fake) };
}

describe('ProductsService', () => {
  describe('create', () => {
    it('stores a product listed in a platform category', async () => {
      const { fake, svc } = setup();
      const result = await svc.create(valid);
      expect(fake.products).toHaveLength(1);
      expect(result.categoryPath).toBe('Electronics / Phones');
      expect(result.id).toBe(fake.products[0].id);
    });

    it('rejects a category outside the platform set and stores nothing', async () => {
      const { fake, svc } = setup();
      const err = await svc.create({ ...valid, categorySlug: 'gadgets' }).catch((e) => e);
      expect(err).toBeInstanceOf(UnprocessableEntityException);
      expect(JSON.stringify(err.getResponse())).toContain('Pick a platform category');
      expect(err.getResponse()).toMatchObject({ field: 'category' });
      expect(fake.products).toHaveLength(0);
    });

    it('rejects a blank category the same way', async () => {
      const { fake, svc } = setup();
      await expect(svc.create({ ...valid, categorySlug: '' })).rejects.toBeInstanceOf(UnprocessableEntityException);
      expect(fake.products).toHaveLength(0);
    });

    it.each([
      ['blank name', { name: ' ' }],
      ['blank seller', { sellerName: '' }],
      ['zero price', { priceMinor: 0 }],
      ['fractional price', { priceMinor: 1.5 }],
    ])('rejects %s and stores nothing', async (_label, patch) => {
      const { fake, svc } = setup();
      await expect(svc.create({ ...valid, ...patch })).rejects.toBeInstanceOf(BadRequestException);
      expect(fake.products).toHaveLength(0);
    });

    it('offers the seller exactly the categories the service accepts', async () => {
      const { fake, svc } = setup();
      const choices = await new CategoriesService(fake).choices();
      for (const c of choices) await svc.create({ ...valid, categorySlug: c.slug });
      expect(fake.products).toHaveLength(choices.length);
    });
  });
});

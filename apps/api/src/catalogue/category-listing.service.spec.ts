import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { InMemoryCatalogue } from '../../test/in-memory-catalogue';
import { CategoryListingService } from './category-listing.service';

function setup() {
  const fake = new InMemoryCatalogue();
  return { fake, svc: new CategoryListingService(fake, fake) };
}

describe('CategoryListingService', () => {
  describe('products', () => {
    it('shows a product on its own category page and not on another', async () => {
      const { fake, svc } = setup();
      const [inPhones] = fake.seed('phones', 1);
      const [inBooks] = fake.seed('books', 1);
      const phones = (await svc.listing('phones', 1)).products.map((p) => p.id);
      expect(phones).toContain(inPhones.id);
      expect(phones).not.toContain(inBooks.id);
      expect((await svc.listing('books', 1)).products.map((p) => p.id)).not.toContain(inPhones.id);
    });
  });

  describe('parent and subcategories', () => {
    it('lists subcategories and includes their products on the parent page', async () => {
      const { fake, svc } = setup();
      const [p] = fake.seed('phones', 1);
      const electronics = await svc.listing('electronics', 1);
      expect(electronics.subcategories.map((s) => s.slug)).toEqual(['phones', 'laptops', 'audio']);
      expect(electronics.products.map((x) => x.id)).toContain(p.id);
      expect(electronics.category.parent).toBeNull();
    });

    it('gives a subcategory its own page with its parent', async () => {
      const { svc } = setup();
      const phones = await svc.listing('phones', 1);
      expect(phones.category.parent).toEqual({ slug: 'electronics', name: 'Electronics' });
      expect(phones.subcategories).toEqual([]);
    });
  });

  describe('empty', () => {
    it('has no products and no next page', async () => {
      const { svc } = setup();
      const l = await svc.listing('garden', 1);
      expect(l.products).toEqual([]);
      expect(l.total).toBe(0);
      expect(l.hasNext).toBe(false);
    });
  });

  describe('pagination', () => {
    it('pages 31 products as 24 then 7', async () => {
      const { fake, svc } = setup();
      fake.seed('phones', 31);
      const p1 = await svc.listing('phones', 1);
      expect(p1.products).toHaveLength(24);
      expect(p1.pageSize).toBe(24);
      expect(p1.hasNext).toBe(true);
      expect(p1.hasPrevious).toBe(false);
      const p2 = await svc.listing('phones', 2);
      expect(p2.products).toHaveLength(7);
      expect(p2.hasPrevious).toBe(true);
      expect(p2.hasNext).toBe(false);
    });

    it('fits exactly 24 on one page with no next', async () => {
      const { fake, svc } = setup();
      fake.seed('audio', 24);
      const l = await svc.listing('audio', 1);
      expect(l.products).toHaveLength(24);
      expect(l.totalPages).toBe(1);
      expect(l.hasNext).toBe(false);
    });

    it('has a next page at 25', async () => {
      const { fake, svc } = setup();
      fake.seed('audio', 25);
      expect((await svc.listing('audio', 1)).hasNext).toBe(true);
    });

    it('rejects a page that is not a positive integer', async () => {
      const { svc } = setup();
      await expect(svc.listing('phones', 0)).rejects.toBeInstanceOf(BadRequestException);
      await expect(svc.listing('phones', Number('abc'))).rejects.toBeInstanceOf(BadRequestException);
      await expect(svc.listing('phones', 1.5)).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown slug', async () => {
      const { svc } = setup();
      await expect(svc.listing('gadgets', 1)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});

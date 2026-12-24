import { describe, expect, it } from 'vitest';
import { InMemoryCatalogue } from '../../test/in-memory-catalogue';
import { CategoriesService } from './categories.service';

describe('CategoriesService', () => {
  describe('tree', () => {
    it('returns exactly the platform set, empty categories included', async () => {
      const svc = new CategoriesService(new InMemoryCatalogue());
      const tree = await svc.tree();
      expect(tree.map((c) => c.name)).toEqual(['Electronics', 'Home & kitchen', 'Books', 'Garden', 'Toys & games']);
      expect(tree.map((c) => c.name)).toContain('Garden');
      expect(tree[0].children.map((c) => c.slug)).toEqual(['phones', 'laptops', 'audio']);
      expect(tree[3].children).toEqual([]);
    });
  });

  describe('choices', () => {
    it('flattens the same set for the seller select', async () => {
      const svc = new CategoriesService(new InMemoryCatalogue());
      const choices = await svc.choices();
      expect(choices).toHaveLength(10);
      expect(choices.map((c) => c.label).slice(0, 4)).toEqual([
        'Electronics',
        'Electronics / Phones',
        'Electronics / Laptops',
        'Electronics / Audio',
      ]);
    });

    it('shows a category added to the set in both tree and choices', async () => {
      const fake = new InMemoryCatalogue();
      fake.addCategory('pets', 'Pets');
      const svc = new CategoriesService(fake);
      expect((await svc.tree()).map((c) => c.slug)).toContain('pets');
      expect((await svc.choices()).map((c) => c.slug)).toContain('pets');
    });
  });
});

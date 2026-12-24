import { UnprocessableEntityException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { CategoryListingController } from './category-listing.controller';
import { CategoryListingService } from './category-listing.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('catalogue controllers', () => {
  it('GET /categories returns the tree and the seller choices from one service', async () => {
    const service = { tree: vi.fn().mockResolvedValue([{ slug: 'books' }]), choices: vi.fn().mockResolvedValue([{ slug: 'books' }]) };
    const ref = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: service }],
    }).compile();
    expect(await ref.get(CategoriesController).list()).toEqual({
      categories: [{ slug: 'books' }],
      choices: [{ slug: 'books' }],
    });
  });

  it('GET /categories/:slug/products passes the page as a number, default 1', async () => {
    const service = { listing: vi.fn().mockResolvedValue({}) };
    const ref = await Test.createTestingModule({
      controllers: [CategoryListingController],
      providers: [{ provide: CategoryListingService, useValue: service }],
    }).compile();
    const controller = ref.get(CategoryListingController);
    await controller.listing('phones', '2');
    await controller.listing('phones', undefined);
    expect(service.listing).toHaveBeenNthCalledWith(1, 'phones', 2);
    expect(service.listing).toHaveBeenNthCalledWith(2, 'phones', 1);
  });

  it('POST /products delegates and lets the 422 through', async () => {
    const service = {
      create: vi
        .fn()
        .mockResolvedValueOnce({ id: 1, categoryPath: 'Books' })
        .mockRejectedValueOnce(new UnprocessableEntityException({ field: 'category', message: 'Pick a platform category.' })),
    };
    const ref = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: service }],
    }).compile();
    const controller = ref.get(ProductsController);
    const body = { name: 'n', priceMinor: 100, sellerName: 's', categorySlug: 'books' };
    expect(await controller.create(body)).toEqual({ id: 1, categoryPath: 'Books' });
    await expect(controller.create({ ...body, categorySlug: 'gadgets' })).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

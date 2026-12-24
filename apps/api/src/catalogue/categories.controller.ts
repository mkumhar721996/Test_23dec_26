import { Controller, Get, Inject } from '@nestjs/common';
import { CategoriesService, type CategoryChoice, type CategoryNode } from './categories.service';

@Controller('categories')
export class CategoriesController {
  constructor(@Inject(CategoriesService) private readonly categories: CategoriesService) {}

  @Get()
  async list(): Promise<{ categories: CategoryNode[]; choices: CategoryChoice[] }> {
    const [categories, choices] = await Promise.all([this.categories.tree(), this.categories.choices()]);
    return { categories, choices };
  }
}

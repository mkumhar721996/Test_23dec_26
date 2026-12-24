import { Inject, Injectable } from '@nestjs/common';
import { CATEGORY_REPOSITORY, type CategoryRepository } from './category.repository';

export interface CategoryNode {
  id: number;
  slug: string;
  name: string;
  children: CategoryNode[];
}

export interface CategoryChoice {
  id: number;
  slug: string;
  label: string;
}

@Injectable()
export class CategoriesService {
  constructor(@Inject(CATEGORY_REPOSITORY) private readonly categories: CategoryRepository) {}

  async tree(): Promise<CategoryNode[]> {
    const all = [...(await this.categories.findAll())].sort((a, b) => a.position - b.position || a.id - b.id);
    const build = (parentId: number | null): CategoryNode[] =>
      all
        .filter((c) => c.parentId === parentId)
        .map((c) => ({ id: c.id, slug: c.slug, name: c.name, children: build(c.id) }));
    return build(null);
  }

  async choices(): Promise<CategoryChoice[]> {
    const flatten = (nodes: CategoryNode[], prefix: string): CategoryChoice[] =>
      nodes.flatMap((n) => {
        const label = prefix ? `${prefix} / ${n.name}` : n.name;
        return [{ id: n.id, slug: n.slug, label }, ...flatten(n.children, label)];
      });
    return flatten(await this.tree(), '');
  }
}

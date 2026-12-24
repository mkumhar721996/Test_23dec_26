export function parsePage(raw: string | undefined): number {
  const page = Number(raw);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

export function pageHref(slug: string, page: number): string {
  const base = `/categories/${slug}`;
  return page <= 1 ? base : `${base}?page=${page}`;
}

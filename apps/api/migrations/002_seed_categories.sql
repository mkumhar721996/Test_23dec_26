insert into categories (slug, name, parent_id, position) values
  ('electronics', 'Electronics', null, 1),
  ('home-kitchen', 'Home & kitchen', null, 2),
  ('books', 'Books', null, 3),
  ('garden', 'Garden', null, 4),
  ('toys-games', 'Toys & games', null, 5)
on conflict (slug) do nothing;

insert into categories (slug, name, parent_id, position)
select v.slug, v.name, p.id, v.position
from (values
  ('phones', 'Phones', 'electronics', 1),
  ('laptops', 'Laptops', 'electronics', 2),
  ('audio', 'Audio', 'electronics', 3),
  ('cookware', 'Cookware', 'home-kitchen', 1),
  ('furniture', 'Furniture', 'home-kitchen', 2)
) as v (slug, name, parent_slug, position)
join categories p on p.slug = v.parent_slug
on conflict (slug) do nothing;

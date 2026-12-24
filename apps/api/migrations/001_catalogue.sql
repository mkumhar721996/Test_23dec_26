create table categories (
  id serial primary key,
  slug text not null unique,
  name text not null,
  parent_id integer references categories (id),
  position integer not null default 0
);

create table products (
  id serial primary key,
  name text not null,
  price_minor integer not null check (price_minor > 0),
  currency text not null default 'INR',
  seller_name text not null,
  category_id integer not null references categories (id),
  created_at timestamptz not null default now()
);

create index products_category_id_idx on products (category_id);
create index categories_parent_id_idx on categories (parent_id);

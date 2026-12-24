CREATE TABLE IF NOT EXISTS sellers (
  id uuid PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL
);

CREATE TABLE IF NOT EXISTS product_images (
  product_id uuid NOT NULL REFERENCES products (id),
  position int NOT NULL,
  url text NOT NULL,
  alt text NOT NULL,
  PRIMARY KEY (product_id, position)
);

CREATE TABLE IF NOT EXISTS product_specifications (
  product_id uuid NOT NULL REFERENCES products (id),
  position int NOT NULL,
  name text NOT NULL,
  value text NOT NULL,
  PRIMARY KEY (product_id, position)
);

CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES products (id),
  seller_id uuid NOT NULL REFERENCES sellers (id),
  price numeric(12, 2) NOT NULL,
  currency char(3) NOT NULL,
  in_stock boolean NOT NULL,
  delivery_note text NULL,
  position int NOT NULL,
  UNIQUE (product_id, position)
);

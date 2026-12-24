// E2E fixture only, never run outside e2e: DATABASE_URL must be a disposable local database.
// Recreates the products whose seller_name = 'e2e': 31 in Phones, exactly 24 in Audio, none in Garden.
import { Client } from 'pg';

const FIXTURE: Array<[slug: string, count: number]> = [
  ['phones', 31],
  ['audio', 24],
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set.');
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("delete from products where seller_name = 'e2e'");
    for (const [slug, count] of FIXTURE) {
      await client.query(
        `insert into products (name, price_minor, seller_name, category_id)
         select $1 || ' ' || n, 100000 + n, 'e2e', c.id
         from categories c, generate_series(1, $2::int) as n
         where c.slug = $3`,
        [slug, count, slug],
      );
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

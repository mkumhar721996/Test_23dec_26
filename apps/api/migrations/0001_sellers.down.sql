DROP TABLE IF EXISTS seller_documents;
DROP TABLE IF EXISTS seller_staff;
DROP TABLE IF EXISTS sellers;
DELETE FROM schema_migrations WHERE name = '0001_sellers.sql';

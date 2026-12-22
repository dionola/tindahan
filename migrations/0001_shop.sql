CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE passkeys (
  id TEXT PRIMARY KEY, public_key TEXT NOT NULL, counter INTEGER NOT NULL,
  transports TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL
);
-- kind: setup (before there is an owner), owner, or challenge (one passkey attempt)
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, kind TEXT NOT NULL, data TEXT, expires_at INTEGER NOT NULL);
CREATE TABLE attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL);

-- Photos live here (as base64), not in a separate storage service, so setup needs nothing else switched on.
CREATE TABLE images (id TEXT PRIMARY KEY, type TEXT NOT NULL, data TEXT NOT NULL);

CREATE TABLE products (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0), stock INTEGER NOT NULL CHECK (stock >= 0),
  category TEXT NOT NULL DEFAULT '', image TEXT NOT NULL DEFAULT '', visible INTEGER NOT NULL DEFAULT 1,
  sample INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX products_category ON products (visible, category);

CREATE VIRTUAL TABLE product_words USING fts5(title, category, description, tokenize = 'porter unicode61');
CREATE VIRTUAL TABLE product_letters USING fts5(title, tokenize = 'trigram');
CREATE TRIGGER products_added AFTER INSERT ON products BEGIN
  INSERT INTO product_words (rowid, title, category, description) VALUES (new.id, new.title, new.category, new.description);
  INSERT INTO product_letters (rowid, title) VALUES (new.id, new.title);
END;
CREATE TRIGGER products_changed AFTER UPDATE OF title, category, description ON products BEGIN
  UPDATE product_words SET title = new.title, category = new.category, description = new.description WHERE rowid = new.id;
  UPDATE product_letters SET title = new.title WHERE rowid = new.id;
END;
CREATE TRIGGER products_removed AFTER DELETE ON products BEGIN
  DELETE FROM product_words WHERE rowid = old.id;
  DELETE FROM product_letters WHERE rowid = old.id;
END;

CREATE TABLE orders (
  id TEXT PRIMARY KEY, number INTEGER NOT NULL UNIQUE, status TEXT NOT NULL DEFAULT 'new',
  name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL, area TEXT NOT NULL,
  notes TEXT NOT NULL, payment TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0,
  subtotal INTEGER NOT NULL, delivery INTEGER NOT NULL, total INTEGER NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX orders_recent ON orders (created_at DESC);
-- product_id stays after a product is deleted, so old orders keep their lines
CREATE TABLE order_items (
  order_id TEXT NOT NULL REFERENCES orders (id), product_id INTEGER NOT NULL, title TEXT NOT NULL,
  price INTEGER NOT NULL, qty INTEGER NOT NULL CHECK (qty > 0), PRIMARY KEY (order_id, product_id)
);

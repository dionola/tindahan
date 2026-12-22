-- Sizes, colours and so on. Each one has its own stock, and its own price if it differs.
CREATE TABLE options (
  id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products (id) ON DELETE CASCADE, name TEXT NOT NULL,
  price INTEGER CHECK (price >= 0), stock INTEGER NOT NULL CHECK (stock >= 0), position INTEGER NOT NULL DEFAULT 0, UNIQUE (product_id, name)
);
-- A product with options always shows their total stock.
CREATE TRIGGER options_added AFTER INSERT ON options BEGIN
  UPDATE products SET stock = (SELECT coalesce(sum(stock), 0) FROM options WHERE product_id = new.product_id) WHERE id = new.product_id;
END;
CREATE TRIGGER options_changed AFTER UPDATE OF stock ON options BEGIN
  UPDATE products SET stock = (SELECT coalesce(sum(stock), 0) FROM options WHERE product_id = new.product_id) WHERE id = new.product_id;
END;
CREATE TRIGGER options_removed AFTER DELETE ON options BEGIN
  UPDATE products SET stock = (SELECT coalesce(sum(stock), 0) FROM options WHERE product_id = old.product_id) WHERE id = old.product_id;
END;
-- 1 when options have different prices, so lists can say "From".
ALTER TABLE products ADD COLUMN price_varies INTEGER NOT NULL DEFAULT 0;

-- The same product can now be in an order more than once, with different options.
CREATE TABLE order_lines (
  order_id TEXT NOT NULL REFERENCES orders (id), product_id INTEGER NOT NULL, option_id INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL,
  option TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL, qty INTEGER NOT NULL CHECK (qty > 0), PRIMARY KEY (order_id, product_id, option_id)
);
INSERT INTO order_lines (order_id, product_id, title, price, qty) SELECT order_id, product_id, title, price, qty FROM order_items;
DROP TABLE order_items;
ALTER TABLE order_lines RENAME TO order_items;

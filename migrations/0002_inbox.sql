-- One conversation, wherever it came from: the shop's chat, the contact form, or email.
CREATE TABLE threads (
  id INTEGER PRIMARY KEY, token_hash TEXT UNIQUE, channel TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', contact TEXT NOT NULL DEFAULT '',
  subject TEXT NOT NULL DEFAULT '', person INTEGER NOT NULL DEFAULT 0, unread INTEGER NOT NULL DEFAULT 0, closed INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL
);
CREATE INDEX threads_recent ON threads (closed, updated_at DESC);
CREATE TABLE messages (
  id INTEGER PRIMARY KEY, thread_id INTEGER NOT NULL REFERENCES threads (id) ON DELETE CASCADE, sender TEXT NOT NULL CHECK (sender IN ('shopper', 'assistant', 'owner')),
  text TEXT NOT NULL, products TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL
);
CREATE INDEX messages_thread ON messages (thread_id, id);
-- What the assistant used each day, in Cloudflare's own AI units.
CREATE TABLE ai_usage (day TEXT PRIMARY KEY, units REAL NOT NULL, replies INTEGER NOT NULL);

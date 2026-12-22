import { parseTheme, type Theme } from './theme'

export type Env = { DB: D1Database; AI?: Ai; SETUP_CODE?: string }

export type Shop = { name: string; tagline: string; kind: string; email: string; phone: string; about: string }
export type Brand = { logo: string; showName: boolean; heroImage: string; heroTitle: string; heroText: string; notice: string }
export type Wallet = { on: boolean; name: string; number: string }
export type Payments = { cod: boolean; gcash: Wallet; maya: Wallet; bank: Wallet & { bank: string } }
export type Delivery = { areas: { name: string; on: boolean; fee: number }[]; freeOver: number; time: string; pickup: boolean; pickupAddress: string }
export type Links = { facebook: string; messenger: string; instagram: string; tiktok: string }
export type Helper = { on: boolean; greeting: string; facts: string; monthlyPesos: number }
export type Setup = { done: string[]; open: boolean }
export type Settings = { shop: Shop; brand: Brand; theme: Theme; payments: Payments; delivery: Delivery; links: Links; helper: Helper; setup: Setup; recovery: { hash: string } }

const wallet = { on: false, name: '', number: '' }
export const defaults = (): Settings => ({
  shop: { name: '', tagline: '', kind: 'home', email: '', phone: '', about: '' },
  brand: { logo: '', showName: true, heroImage: '', heroTitle: '', heroText: '', notice: '' },
  theme: parseTheme({}),
  payments: { cod: true, gcash: { ...wallet }, maya: { ...wallet }, bank: { ...wallet, bank: '' } },
  delivery: {
    areas: [['Metro Manila', 10000], ['Luzon', 15000], ['Visayas', 18000], ['Mindanao', 20000]].map(([name, fee]) => ({ name: String(name), on: true, fee: Number(fee) })),
    freeOver: 0, time: '3 to 7 days', pickup: false, pickupAddress: '',
  },
  links: { facebook: '', messenger: '', instagram: '', tiktok: '' },
  helper: { on: true, greeting: '', facts: '', monthlyPesos: 0 },
  setup: { done: [], open: false },
  recovery: { hash: '' },
})

export async function loadSettings(db: D1Database): Promise<Settings> {
  const settings = defaults()
  const { results } = await db.prepare('SELECT key, value FROM settings').all<{ key: keyof Settings; value: string }>()
  for (const { key, value } of results) Object.assign(settings, { [key]: key === 'theme' ? parseTheme(JSON.parse(value)) : { ...settings[key], ...JSON.parse(value) } })
  return settings
}
export const saveSetting = <K extends keyof Settings>(db: D1Database, key: K, value: Settings[K]) =>
  db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').bind(key, JSON.stringify(value))

export type Product = {
  id: number; slug: string; title: string; description: string; price: number; stock: number
  category: string; image: string; visible: number; sample: number; price_varies: number
}
export type Option = { id: number; product_id: number; name: string; price: number | null; stock: number }
export type NewOption = Pick<Option, 'name' | 'price' | 'stock'>
export type NewProduct = Pick<Product, 'title' | 'description' | 'price' | 'stock' | 'category' | 'image' | 'visible'> & { options?: NewOption[] }

/** Written by hand because toLocaleString loads a language library that costs more than the rest of the page. */
export function peso(centavos: number) {
  const [whole, cents] = [Math.trunc(Math.abs(centavos) / 100), Math.abs(centavos) % 100]
  return `${centavos < 0 ? '-' : ''}₱${String(whole).replace(/\B(?=(\d{3})+$)/g, ',')}${cents ? `.${String(cents).padStart(2, '0')}` : ''}`
}
/** "₱1,250.50" → 125050. Returns null for anything that is not a plain positive amount. */
export function centavos(text: unknown): number | null {
  const clean = String(text ?? '').replace(/[₱,\s]|php/gi, '')
  return /^\d{1,7}(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null
}
export const slugify = (text: string) =>
  text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item'

export const optionsOf = async (db: D1Database, productIds: number[]) =>
  (await db.prepare('SELECT * FROM options WHERE product_id IN (SELECT value FROM json_each(?)) ORDER BY position, id').bind(JSON.stringify(productIds)).all<Option>()).results

/** With options, the product's own price is the lowest one, so lists can say "From". */
function priced(p: NewProduct) {
  const prices = (p.options ?? []).map((o) => o.price ?? p.price)
  return { ...p, price: prices.length ? Math.min(...prices) : p.price, varies: Number(new Set(prices).size > 1), options: (p.options ?? []).map((o) => ({ ...o, price: o.price ?? p.price })) }
}
/** Options that keep their name keep their id, so carts holding them still work. */
const optionQueries = (db: D1Database, json: string) => [
  db.prepare(
    `DELETE FROM options WHERE product_id IN (SELECT p.id FROM json_each(?1) j JOIN products p ON p.slug = j.value->>'slug')
       AND NOT EXISTS (SELECT 1 FROM json_each(?1) j JOIN products p ON p.slug = j.value->>'slug', json_each(j.value->'options') o WHERE p.id = options.product_id AND o.value->>'name' = options.name)`,
  ).bind(json),
  db.prepare(
    `INSERT INTO options (product_id, name, price, stock, position)
     SELECT p.id, o.value->>'name', o.value->>'price', o.value->>'stock', o.key FROM json_each(?1) j JOIN products p ON p.slug = j.value->>'slug', json_each(j.value->'options') o WHERE true
     ON CONFLICT (product_id, name) DO UPDATE SET price = excluded.price, stock = excluded.stock, position = excluded.position`,
  ).bind(json),
  // Removing the last option clears the total, so products without options get their own stock back.
  db.prepare("UPDATE products SET stock = (SELECT value->>'stock' FROM json_each(?1) WHERE value->>'slug' = products.slug) WHERE slug IN (SELECT value->>'slug' FROM json_each(?1) WHERE json_array_length(value->'options') = 0)").bind(json),
]

/** Adds products, or updates the ones that already have the same name. The same few queries however long the list is. */
export async function putProducts(db: D1Database, list: NewProduct[], sample = false) {
  const rows = [...new Map(list.map((p) => [slugify(p.title), { ...priced(p), slug: slugify(p.title) }])).values()]
  const json = JSON.stringify(rows)
  await db.batch([
    db.prepare(
      `INSERT INTO products (slug, title, description, price, stock, category, image, visible, price_varies, sample)
       SELECT value->>'slug', value->>'title', value->>'description', value->>'price', value->>'stock', value->>'category', value->>'image', value->>'visible', value->>'varies', ?2
       FROM json_each(?1) WHERE true
       ON CONFLICT (slug) DO UPDATE SET title = excluded.title, description = excluded.description, price = excluded.price, stock = excluded.stock, price_varies = excluded.price_varies,
         category = excluded.category, image = CASE WHEN excluded.image = '' THEN products.image ELSE excluded.image END, visible = excluded.visible, sample = excluded.sample`,
    ).bind(json, Number(sample)),
    ...optionQueries(db, json),
  ])
  return rows.length
}
export async function updateProduct(db: D1Database, id: number, product: NewProduct) {
  const { slug } = (await db.prepare('SELECT slug FROM products WHERE id = ?').bind(id).first<{ slug: string }>()) ?? {}
  if (!slug) return
  const p = priced(product)
  await db.batch([
    db.prepare('UPDATE products SET title = ?, price = ?, stock = ?, category = ?, description = ?, image = ?, visible = ?, price_varies = ?, sample = 0 WHERE id = ?').bind(p.title, p.price, p.stock, p.category, p.description, p.image, p.visible, p.varies, id),
    ...optionQueries(db, JSON.stringify([{ ...p, slug }])),
  ])
}

const quoted = (words: string[], end = '') => words.map((w) => `"${w}"${end}`).join(' OR ')
/** Matches whole words first, then groups of three letters, so "cushon" still finds "cushion". */
export async function findProducts(db: D1Database, options: { q?: string; category?: string; limit?: number }): Promise<Product[]> {
  const { q = '', category = '', limit = 200 } = options
  const words = q.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu)?.slice(0, 12) ?? []
  if (!words.length) {
    const where = category ? 'AND category = ?2' : 'AND ?2 = ?2'
    return (await db.prepare(`SELECT * FROM products WHERE visible = 1 ${where} ORDER BY stock = 0, id LIMIT ?1`).bind(limit, category).all<Product>()).results
  }
  const letters = [...new Set(words.flatMap((w) => Array.from({ length: Math.max(0, w.length - 2) }, (_, i) => w.slice(i, i + 3))))]
  const lists = await db.batch<Product>([
    db.prepare('SELECT p.* FROM product_words w JOIN products p ON p.id = w.rowid WHERE product_words MATCH ? AND visible = 1 ORDER BY bm25(product_words, 5, 2, 1) LIMIT 40').bind(quoted(words, '*')),
    ...(letters.length ? [db.prepare('SELECT p.* FROM product_letters l JOIN products p ON p.id = l.rowid WHERE product_letters MATCH ? AND visible = 1 ORDER BY l.rank LIMIT 40').bind(quoted(letters))] : []),
  ])
  const found = new Map<number, Product & { score: number }>()
  lists.forEach(({ results }, list) => results.forEach((p, i) => {
    // Sharing one or two letter groups is chance, not a typo.
    const shared = letters.filter((l) => p.title.toLowerCase().includes(l)).length
    if (list === 1 && shared < Math.max(2, letters.length * 0.4)) return
    found.set(p.id, { ...p, score: (found.get(p.id)?.score ?? 0) + 1 / (60 + i) })
  }))
  return [...found.values()].filter((p) => !category || p.category === category).sort((a, b) => b.score - a.score).slice(0, limit)
}
export const categories = async (db: D1Database) =>
  (await db.prepare("SELECT DISTINCT category FROM products WHERE visible = 1 AND category <> '' ORDER BY category").all<{ category: string }>()).results.map((r) => r.category)

export type Order = {
  id: string; number: number; status: Status; name: string; phone: string; email: string; address: string; area: string
  notes: string; payment: string; paid: number; subtotal: number; delivery: number; total: number; created_at: number
}
export type OrderItem = { order_id: string; product_id: number; option_id: number; option: string; title: string; price: number; qty: number }
export const STATUSES = { new: 'New', packed: 'Packed', sent: 'On the way', done: 'Delivered', cancelled: 'Cancelled' } as const
export type Status = keyof typeof STATUSES
export type CartLine = Product & { qty: number; key: string; option_id: number; option: string }

/** Cart keys are "12" for a product, or "12_5" for its option 5. A product with options always needs one. */
export async function cartLines(db: D1Database, cart: Record<string, number>): Promise<CartLine[]> {
  const wanted = Object.entries(cart).map(([key, qty]) => ({ key, qty, product: Number(key.split('_')[0]), option: Number(key.split('_')[1] ?? 0) }))
  if (!wanted.length) return []
  const { results } = await db.prepare(
    `SELECT p.*, coalesce(o.price, p.price) AS price, coalesce(o.stock, p.stock) AS stock, c.value->>'qty' AS qty, c.value->>'key' AS key, coalesce(o.id, 0) AS option_id, coalesce(o.name, '') AS option
     FROM json_each(?) c JOIN products p ON p.id = c.value->>'product' LEFT JOIN options o ON o.id = c.value->>'option' AND o.product_id = p.id
     WHERE p.visible = 1 AND (o.id IS NOT NULL OR (c.value->>'option' = 0 AND NOT EXISTS (SELECT 1 FROM options WHERE product_id = p.id))) ORDER BY p.id, o.position`,
  ).bind(JSON.stringify(wanted)).all<CartLine>()
  return results
}
export const deliveryFee = (delivery: Delivery, area: string, subtotal: number) =>
  delivery.freeOver > 0 && subtotal >= delivery.freeOver ? 0 : (delivery.areas.find((a) => a.on && a.name === area)?.fee ?? 0)

/**
 * The order, its lines and the stock change happen together or not at all. The database refuses stock below zero,
 * so when two shoppers race for the last item only one order goes through.
 */
export async function placeOrder(db: D1Database, order: Omit<Order, 'number' | 'status' | 'paid' | 'created_at'>, lines: CartLine[]): Promise<'placed' | 'sold-out'> {
  const items = JSON.stringify(lines.map(({ id, title, price, qty, option_id, option }) => ({ id, title, price, qty, option_id, option })))
  const o = order
  try {
    await db.batch([
      db.prepare(
        `INSERT INTO orders (id, number, name, phone, email, address, area, notes, payment, subtotal, delivery, total, created_at)
         VALUES (?1, (SELECT coalesce(max(number), 1000) + 1 FROM orders), ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)`,
      ).bind(o.id, o.name, o.phone, o.email, o.address, o.area, o.notes, o.payment, o.subtotal, o.delivery, o.total, Date.now()),
      db.prepare("INSERT INTO order_items (order_id, product_id, option_id, title, option, price, qty) SELECT ?1, value->>'id', value->>'option_id', value->>'title', value->>'option', value->>'price', value->>'qty' FROM json_each(?2)").bind(o.id, items),
      db.prepare("UPDATE products SET stock = stock - (SELECT value->>'qty' FROM json_each(?1) WHERE value->>'id' = products.id AND value->>'option_id' = 0) WHERE id IN (SELECT value->>'id' FROM json_each(?1) WHERE value->>'option_id' = 0)").bind(items),
      db.prepare("UPDATE options SET stock = stock - (SELECT value->>'qty' FROM json_each(?1) WHERE value->>'option_id' = options.id) WHERE id IN (SELECT value->>'option_id' FROM json_each(?1))").bind(items),
    ])
    return 'placed'
  } catch (error) {
    // Pressing the button twice sends the same order id again: keep the first one.
    if (/UNIQUE.*orders\.id/i.test(String(error))) return 'placed'
    if (/CHECK/i.test(String(error))) return 'sold-out'
    throw error
  }
}
/** Cancelling puts the stock back, once, even if the button is pressed twice. */
export async function setStatus(db: D1Database, id: string, status: Status) {
  if (status !== 'cancelled') return db.prepare("UPDATE orders SET status = ? WHERE id = ? AND status <> 'cancelled'").bind(status, id).run()
  const open = "EXISTS (SELECT 1 FROM orders WHERE id = ?1 AND status IN ('new', 'packed'))"
  return db.batch([
    db.prepare(
      `UPDATE products SET stock = stock + (SELECT qty FROM order_items WHERE order_id = ?1 AND product_id = products.id AND option_id = 0)
       WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ?1 AND option_id = 0) AND NOT EXISTS (SELECT 1 FROM options WHERE product_id = products.id) AND ${open}`,
    ).bind(id),
    db.prepare(
      `UPDATE options SET stock = stock + (SELECT qty FROM order_items WHERE order_id = ?1 AND option_id = options.id)
       WHERE id IN (SELECT option_id FROM order_items WHERE order_id = ?1) AND ${open}`,
    ).bind(id),
    db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status IN ('new', 'packed')").bind(id),
  ])
}

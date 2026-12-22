import { defaults, type Env, type Product } from './data'

/**
 * Cloudflare starts a fresh copy of the shop now and then, and its first page takes several times longer to compute.
 * Drawing a few pages while the copy starts moves that work out of the visit, where the free plan allows 10 ms.
 * The database here is pretend: it always answers with one made-up product.
 */
export async function warmUp(fetch: (request: Request, env: Env) => Response | Promise<Response>) {
  const product: Product = { id: 1, slug: 'a', title: 'A', description: 'A', price: 100000, stock: 3, category: 'A', image: '', visible: 1, sample: 0, price_varies: 1 }
  const settings = defaults()
  const saved = Object.entries({ ...settings, shop: { ...settings.shop, name: 'A' }, setup: { ...settings.setup, open: true } }).map(([key, value]) => ({ key, value: JSON.stringify(value) }))
  const statement = (sql: string) => {
    const rows: unknown[] = /FROM settings/.test(sql) ? saved : /FROM products|JOIN products/.test(sql) ? [{ ...product, qty: 1, key: '1', option: '', option_id: 0, n: 1 }] : /FROM options/.test(sql) ? [{ id: 1, product_id: 1, name: 'A', price: null, stock: 3 }] : []
    const self = { bind: () => self, all: async () => ({ results: rows, meta: {} }), first: async () => rows[0] ?? null, run: async () => ({ results: [], meta: {} }) }
    return self
  }
  const DB = { prepare: statement, batch: async (list: { all(): Promise<unknown> }[]) => Promise.all(list.map((s) => s.all())) } as unknown as D1Database
  // Never stop the shop from starting because of this.
  try { for (let i = 0; i < 3; i++) for (const path of ['/', '/?q=a', '/p/a', '/cart', '/info', '/contact']) await (await fetch(new Request(`https://warm.invalid${path}`, { headers: { cookie: 'cart=1-1' } }), { DB } as Env)).text() } catch (error) { console.warn('warm-up skipped', error) }
}

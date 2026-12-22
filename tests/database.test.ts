import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest'
import { cartLines, findProducts, optionsOf, placeOrder, putProducts, setStatus, updateProduct } from '../src/data'
import { answer, monthUsage } from '../src/helper'
import { receiveEmail, threadMessages, type Thread } from '../src/inbox'
import { loadSettings } from '../src/data'
import { freshDatabase } from './setup'

let db: D1Database
let stop: () => Promise<void>
beforeAll(async () => {
  ;[db, stop] = await freshDatabase()
})
afterAll(() => stop())
beforeEach(async () => { await db.batch(['order_items', 'orders', 'options', 'products', 'messages', 'threads', 'ai_usage'].map((t) => db.prepare(`DELETE FROM ${t}`))) })

const product = (title: string, stock = 5, price = 10000) => ({ title, stock, price, category: '', description: '', image: '', visible: 1 })
const order = (id: string) => ({ id, name: 'Sam', phone: '0917', email: '', address: 'x', area: 'Luzon', notes: '', payment: 'cod', subtotal: 0, delivery: 0, total: 0 })
const stockOf = async (title: string) => (await db.prepare('SELECT stock FROM products WHERE title = ?').bind(title).first<{ stock: number }>())!.stock

it('never sells more than there is, even when 20 people order at once', async () => {
  await putProducts(db, [product('Mug', 5), product('Lamp', 50)])
  const lines = await cartLines(db, Object.fromEntries((await findProducts(db, {})).map((p) => [p.id, 1])))
  const results = await Promise.all(Array.from({ length: 20 }, (_, i) => placeOrder(db, order(`o${i}`), lines)))
  expect(results.filter((r) => r === 'placed')).toHaveLength(5)
  expect([await stockOf('Mug'), await stockOf('Lamp')]).toEqual([0, 45])
  expect((await db.prepare('SELECT count(*) n, count(DISTINCT number) d FROM orders').first())).toEqual({ n: 5, d: 5 })
})
it('takes one order when the button is pressed twice, and gives stock back once when cancelled twice', async () => {
  await putProducts(db, [product('Mug', 5)])
  const lines = await cartLines(db, { [(await findProducts(db, {}))[0].id]: 2 })
  expect([await placeOrder(db, order('same'), lines), await placeOrder(db, order('same'), lines)]).toEqual(['placed', 'placed'])
  expect(await stockOf('Mug')).toBe(3)
  await Promise.all([setStatus(db, 'same', 'cancelled'), setStatus(db, 'same', 'cancelled')])
  expect(await stockOf('Mug')).toBe(5)
  await setStatus(db, 'same', 'sent')
  expect((await db.prepare('SELECT status FROM orders').first<{ status: string }>())!.status).toBe('cancelled')
})
it('keeps separate stock and prices for each option', async () => {
  const shirt = (options: { name: string; price: number | null; stock: number }[]) => ({ ...product('Shirt', 99, 35000), options })
  await putProducts(db, [shirt([{ name: 'Small', price: null, stock: 2 }, { name: 'Large', price: 40000, stock: 1 }])])
  const [p] = await findProducts(db, {})
  expect([p.price, p.stock, p.price_varies]).toEqual([35000, 3, 1])
  const [small, large] = await optionsOf(db, [p.id])
  expect(await cartLines(db, { [p.id]: 1 }), 'an option must be chosen').toEqual([])
  expect(await cartLines(db, { [`${p.id}_9999`]: 1 })).toEqual([])
  const lines = await cartLines(db, { [`${p.id}_${small.id}`]: 1, [`${p.id}_${large.id}`]: 1 })
  expect(lines.map((l) => [l.option, l.price, l.stock])).toEqual([['Small', 35000, 2], ['Large', 40000, 1]])
  const results = await Promise.all(['a', 'b', 'c'].map((id) => placeOrder(db, order(id), lines)))
  expect(results.filter((x) => x === 'placed')).toHaveLength(1)
  expect(await stockOf('Shirt')).toBe(1)
  expect((await optionsOf(db, [p.id])).map((o) => o.stock)).toEqual([1, 0])
  const placed = (await db.prepare('SELECT id FROM orders').first<{ id: string }>())!.id
  await setStatus(db, placed, 'cancelled')
  expect((await optionsOf(db, [p.id])).map((o) => o.stock)).toEqual([2, 1])
  // Editing keeps the id of an option that keeps its name, and removing all options restores plain stock.
  await updateProduct(db, p.id, shirt([{ name: 'Large', price: null, stock: 4 }]))
  expect((await optionsOf(db, [p.id])).map((o) => [o.id, o.stock])).toEqual([[large.id, 4]])
  await updateProduct(db, p.id, { ...product('Shirt', 7), options: [] })
  expect([await stockOf('Shirt'), (await optionsOf(db, [p.id])).length]).toEqual([7, 0])
})
it('finds products through typos and survives strange searches', async () => {
  await putProducts(db, [product('Cinnamon roll'), product('Cushion cover'), product('Desk lamp')])
  const titles = async (q: string) => (await findProducts(db, { q })).map((p) => p.title)
  expect(await titles('cinamon')).toEqual(['Cinnamon roll'])
  expect(await titles('cushon')).toEqual(['Cushion cover'])
  expect(await titles('bicycle')).toEqual([])
  for (const q of ['"', "'; DROP TABLE products", 'a OR b NOT', '***', '😀', 'x'.repeat(500)]) await titles(q)
  expect(await titles('')).toHaveLength(3)
})
it('puts emails in the inbox and keeps replies together', async () => {
  const mail = (subject: string, body: string) => `From: Jo Reyes <jo@example.com>\r\nTo: shop@example.com\r\nSubject: ${subject}\r\nContent-Type: text/html\r\n\r\n${body}`
  await receiveEmail(db, mail('Office order', '<p>Hello <script>alert(1)</script><b>there</b></p>'), 'jo@example.com')
  await receiveEmail(db, mail('Re: Office order', 'Any news?'), 'jo@example.com')
  const { results } = await db.prepare('SELECT * FROM threads').all<Thread>()
  expect(results).toMatchObject([{ channel: 'email', name: 'Jo Reyes', contact: 'jo@example.com', unread: 2 }])
  const texts = (await threadMessages(db, results[0].id)).map((m) => m.text)
  expect(texts[0]).toMatch(/Hello\s+there/)
  expect(texts[0]).not.toMatch(/alert|</)
})
it('replaces a reply that contains an invented price, and counts what it used', async () => {
  await putProducts(db, [product('Mug', 5, 45000)])
  const say = (content: string) => ({ choices: [{ message: { content } }], usage: { neurons: 7 } })
  const ai = (reply: string) => ({ run: async () => say(reply) }) as unknown as Ai
  const ask = (reply: string) => loadSettings(db).then((s) => answer(ai(reply), db, s, [{ id: 1, sender: 'shopper', text: 'How much is the mug?', products: '[]', created_at: 0 }]))
  expect((await ask('Only ₱99!')).text).not.toContain('99')
  expect((await ask('Delivery to Luzon is ₱150.')).text).toBe('Delivery to Luzon is ₱150.')
  expect((await ask('I will pass this to the owner.')).person).toBe(true)
  expect(await monthUsage(db)).toMatchObject({ units: 21, replies: 3 })
})

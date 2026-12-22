import { warmUp } from './warm'
import { Hono, type Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { allow, countPasskeys, currentRole, finishPasskey, finishSignIn, newRecoveryCode, signIn, signOut, startPasskey, startSignIn, tokenHash, unlockSetup, useRecoveryCode, type App } from './auth'
import { MAX_ROWS, readProducts, TEMPLATE } from './csv'
import { cartLines, categories, centavos, deliveryFee, findProducts, loadSettings, optionsOf, placeOrder, putProducts, saveSetting, setStatus, slugify, STATUSES, updateProduct, type Env, type NewOption, type NewProduct, type Order, type OrderItem, type Product, type Settings, type Status } from './data'
import { answer, mayAnswer, monthUsage } from './helper'
import { addMessage, CHANNELS, openThread, receiveEmail, threadMessages, unreadCount, type Channel, type Thread } from './inbox'
import { AdminPage, CodePage, CostPage, Dashboard, DeliveryForm, HelperForm, InboxPage, LogoForm, LookForm, OpenStep, OrdersPage, OwnerForm, PaymentsForm, ProductForm, ProductsPage, ProductsStep, RecoveryPage, SettingsPage, SetupPage, ShopForm, SignInPage, stepNames, type Check, type Step, type Totals } from './owner'
import { drawingSvg, samplesFor } from './samples'
import { areasOf, CartPage, CheckoutPage, ContactPage, Home, InfoPage, OrderPage, payWays, PICKUP, PrivacyPage, ProductPage, ShopPage, SoonPage } from './shop'
import { KINDS, parseTheme, presetTheme } from './theme'

type C = Context<App>
const app = new Hono<App>()

app.use(async (c, next) => {
  const url = new URL(c.req.url)
  // Every change must come from this site's own pages.
  if (!['GET', 'HEAD'].includes(c.req.method) && c.req.header('origin') !== url.origin) return c.text('This request did not come from the shop.', 403)
  await next()
  const h = c.res.headers
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; form-action 'self'; base-uri 'none'")
  if (url.protocol === 'https:') h.set('Strict-Transport-Security', 'max-age=31536000')
  if (!h.has('Cache-Control')) h.set('Cache-Control', 'private, no-store')
})

app.get('/image/:id', async (c) => {
  const kept = await caches.default.match(c.req.url)
  if (kept) return new Response(kept.body, kept)
  const row = await c.env.DB.prepare('SELECT type, data FROM images WHERE id = ?').bind(c.req.param('id')).first<{ type: string; data: string }>()
  if (!row) return c.text('Not found', 404)
  const response = new Response(Uint8Array.fromBase64(row.data), { headers: { 'Content-Type': row.type, 'Cache-Control': 'public, max-age=31536000, immutable' } })
  c.executionCtx.waitUntil(caches.default.put(c.req.url, response.clone()))
  return response
})

app.use(async (c, next) => {
  c.set('settings', await loadSettings(c.env.DB))
  c.set('role', await currentRole(c))
  await next()
})

const form = async (c: C) => Object.fromEntries([...(await c.req.formData())].filter((e): e is [string, string] => typeof e[1] === 'string').map(([k, v]) => [k, v.trim()]))
const text = (value: string | undefined, max: number) => (value ?? '').slice(0, max)

/* ---------- The shop ---------- */

const secure = (c: C) => new URL(c.req.url).protocol === 'https:'
const KEY = /^[1-9]\d{0,9}(_[1-9]\d{0,9})?$/
function readCart(c: C): Record<string, number> {
  const items = (getCookie(c, 'cart') ?? '').split('.').map((p) => p.split('-')).filter(([key, qty]) => KEY.test(key) && /^[1-9]\d?$/.test(qty))
  return Object.fromEntries(items.slice(0, 40).map(([key, qty]) => [key, Number(qty)]))
}
const writeCart = (c: C, cart: Record<string, number>) =>
  setCookie(c, 'cart', Object.entries(cart).filter(([, q]) => q > 0).slice(0, 40).map(([key, q]) => `${key}-${q}`).join('.'), { path: '/', sameSite: 'Lax', httpOnly: true, secure: secure(c), maxAge: 60 * 60 * 24 * 30 })
const shopPage = (c: C, children: any, extra: { title?: string; description?: string; q?: string } = {}, status: 200 | 404 | 409 | 422 = 200) =>
  c.html(<ShopPage settings={c.get('settings')} cartCount={Object.values(readCart(c)).reduce((a, b) => a + b, 0)} preview={!c.get('settings').setup.open && c.req.header('sec-fetch-dest') !== 'iframe'} {...extra}>{children}</ShopPage>, status)

const OWNER_PATH = /^\/(setup|admin|owner|passkey)(\/|$)/
const shop = new Hono<App>()
shop.use(async (c, next) => {
  if (OWNER_PATH.test(c.req.path)) return next()
  if (c.get('settings').setup.open || c.get('role') || c.req.path.startsWith('/order/')) return next()
  // A brand new shop sends its owner straight to the setup page.
  if (!c.get('settings').shop.name && c.req.path === '/') return c.redirect('/setup')
  return c.html(<ShopPage settings={c.get('settings')}><SoonPage settings={c.get('settings')} /></ShopPage>, 503)
})
shop.get('/', async (c) => {
  const [q, category] = [text(c.req.query('q')?.trim(), 80), text(c.req.query('category'), 40)]
  const [products, groups] = await Promise.all([findProducts(c.env.DB, { q, category }), categories(c.env.DB)])
  const { setup, shop: { kind } } = c.get('settings')
  // While setting up, the preview shows samples, so a look can be judged with something on the shelves.
  const samples = !products.length && !q && !category && !setup.open && setup.done.includes('shop') && c.req.header('sec-fetch-dest') === 'iframe'
  const shelf = samples ? samplesFor(kind).map((p, i): Product => ({ ...p, id: i, slug: slugify(p.title), sample: 1, price_varies: Number(new Set(p.options?.map((o) => o.price)).size > 1) })) : products
  return shopPage(c, <Home settings={c.get('settings')} products={shelf} groups={groups} q={q} category={category} samples={samples} />, { q, title: q || category || undefined })
})
shop.get('/p/:slug', async (c) => {
  const product = await c.env.DB.prepare('SELECT * FROM products WHERE slug = ? AND visible = 1').bind(c.req.param('slug')).first<Product>()
  if (!product) return c.notFound()
  const others = (await findProducts(c.env.DB, { category: product.category, limit: 5 })).filter((p) => p.id !== product.id).slice(0, 4)
  const options = await optionsOf(c.env.DB, [product.id])
  return shopPage(c, <ProductPage product={product} options={options} others={others} settings={c.get('settings')} problem={c.req.query('choose') ? 'Please choose one first.' : undefined} />, { title: product.title, description: product.description.slice(0, 160) || undefined })
})
shop.get('/cart', async (c) => shopPage(c, <CartPage lines={await cartLines(c.env.DB, readCart(c))} settings={c.get('settings')} />, { title: 'Cart' }))
shop.post('/cart/add', async (c) => {
  const f = await form(c)
  const qty = Number(f.qty)
  const key = f.option ? `${f.id}_${f.option}` : (f.id ?? '')
  const cart = readCart(c)
  if (!KEY.test(key) || !Number.isInteger(qty) || qty < 1) return c.redirect('/cart', 303)
  if (!(await cartLines(c.env.DB, { [key]: 1 })).length) {
    const product = await c.env.DB.prepare('SELECT slug FROM products WHERE id = ? AND visible = 1').bind(Number(f.id) || 0).first<{ slug: string }>()
    return c.redirect(product ? `/p/${product.slug}?choose=1` : '/cart', 303)
  }
  cart[key] = Math.min(99, (cart[key] ?? 0) + qty)
  writeCart(c, cart)
  return c.redirect('/cart', 303)
})
shop.post('/cart/set', async (c) => {
  const f = await form(c)
  const cart = readCart(c)
  if (Object.hasOwn(cart, f.key ?? '') && /^\d{1,2}$/.test(f.qty)) cart[f.key] = Number(f.qty)
  writeCart(c, cart)
  return c.redirect('/cart', 303)
})
shop.get('/checkout', async (c) => {
  const lines = await cartLines(c.env.DB, readCart(c))
  if (!lines.length || lines.some((l) => l.qty > l.stock)) return c.redirect('/cart')
  return shopPage(c, <CheckoutPage lines={lines} settings={c.get('settings')} orderId={crypto.randomUUID()} />, { title: 'Check out' })
})
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const goodPhone = (phone: string) => /^\+?[\d\s()-]{7,20}$/.test(phone) && phone.replace(/\D/g, '').length >= 7
shop.post('/checkout', async (c) => {
  const f = await form(c)
  const settings = c.get('settings')
  const orderId = UUID.test(f.order) ? f.order : crypto.randomUUID()
  if (await c.env.DB.prepare('SELECT 1 FROM orders WHERE id = ?').bind(orderId).first()) return c.redirect(`/order/${orderId}`, 303)
  const lines = await cartLines(c.env.DB, readCart(c))
  if (!lines.length) return c.redirect('/cart', 303)
  const again = (problem: string, status: 409 | 422 = 422) => shopPage(c, <CheckoutPage lines={lines} settings={settings} values={f} problem={problem} orderId={orderId} />, { title: 'Check out' }, status)
  const pickup = f.area === PICKUP
  if (!f.name) return again('Please write your name.')
  if (!goodPhone(f.phone ?? '')) return again('Please check your mobile number.')
  if (!areasOf(settings).includes(f.area)) return again('Please choose where to deliver.')
  if (!pickup && (f.address ?? '').length < 8) return again('Please write your full address.')
  if (!payWays(settings).some((w) => w.id === f.payment)) return again('Please choose how to pay.')
  if (lines.some((l) => l.qty > l.stock)) return c.redirect('/cart', 303)
  if (!(await allow(c, 'order', 20, 60))) return again('Too many orders from this connection. Please try again in an hour, or contact us.')
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  const delivery = pickup ? 0 : deliveryFee(settings.delivery, f.area, subtotal)
  const result = await placeOrder(c.env.DB, {
    id: orderId, name: text(f.name, 80), phone: text(f.phone, 20), email: text(f.email, 120), address: pickup ? '' : text(f.address, 300), area: f.area,
    notes: text(f.notes, 300), payment: f.payment, subtotal, delivery, total: subtotal + delivery,
  }, lines)
  if (result === 'sold-out') return c.redirect('/cart', 303)
  writeCart(c, {})
  return c.redirect(`/order/${orderId}`, 303)
})
shop.get('/order/:id', async (c) => {
  const [order, items] = await c.env.DB.batch<any>([c.env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(c.req.param('id')), c.env.DB.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(c.req.param('id'))])
  if (!order.results[0]) return c.notFound()
  return shopPage(c, <OrderPage order={order.results[0] as Order} items={items.results as OrderItem[]} settings={c.get('settings')} />, { title: `Order ${order.results[0].number}` })
})
shop.get('/info', (c) => shopPage(c, <InfoPage settings={c.get('settings')} />, { title: 'Delivery and payment' }))
shop.get('/privacy', (c) => shopPage(c, <PrivacyPage settings={c.get('settings')} />, { title: 'Privacy' }))
shop.get('/contact', (c) => shopPage(c, <ContactPage settings={c.get('settings')} sent={c.req.query('sent') === '1'} />, { title: 'Contact us' }))
shop.post('/contact', async (c) => {
  const f = await form(c)
  const again = (problem: string) => shopPage(c, <ContactPage settings={c.get('settings')} problem={problem} values={f} />, { title: 'Contact us' }, 422)
  if (!f.name || !f.text || !(/.+@.+\..+/.test(f.contact ?? '') || goodPhone(f.contact ?? ''))) return again('Please fill in your name, a message, and an email or mobile number we can reach.')
  if (!(await allow(c, 'contact', 6, 60))) return again('You have sent several messages already. Please wait an hour.')
  if (!f.website) {
    const thread = await openThread(c.env.DB, { channel: 'form', name: text(f.name, 80), contact: text(f.contact, 120) })
    await addMessage(c.env.DB, thread.id, 'shopper', text(f.text, 2000))
  }
  return c.redirect('/contact?sent=1', 303)
})

const myThread = async (c: C) => {
  const token = getCookie(c, 'chat')
  return token ? c.env.DB.prepare('SELECT * FROM threads WHERE token_hash = ?').bind(await tokenHash(token)).first<Thread>() : null
}
/** What the shopper's chat box needs. Sample products have drawings instead of photos. */
const chatMessages = async (c: C, thread: Thread, after: number) => (await threadMessages(c.env.DB, thread.id, after)).map((m) => ({
  ...m, products: (JSON.parse(m.products) as Product[]).map((p) => ({ ...p, drawing: p.image.startsWith('sample:') ? drawingSvg(p.image.slice(7)) : undefined })),
}))
shop.get('/chat', async (c) => {
  const thread = await myThread(c)
  return c.json({ person: Boolean(thread?.person), messages: thread ? await chatMessages(c, thread, Number(c.req.query('after')) || 0) : [] })
})
shop.post('/chat', async (c) => {
  const body = await c.req.json<{ text?: string }>().catch(() => ({ text: '' }))
  const message = String(body.text ?? '').trim().slice(0, 500)
  if (!message) return c.json({ problem: 'Write a message first.' }, 422)
  if (!(await allow(c, 'chat', 20, 10)) || !(await allow(c, 'chat-all', 600, 60, false))) return c.json({ problem: 'That is a lot of messages. Please wait a few minutes.' }, 429)
  const { DB, AI } = c.env
  const settings = c.get('settings')
  let thread = await myThread(c)
  if (!thread) {
    const token = crypto.randomUUID() + crypto.randomUUID()
    thread = await openThread(DB, { channel: 'chat', tokenHash: await tokenHash(token) })
    setCookie(c, 'chat', token, { path: '/', sameSite: 'Lax', httpOnly: true, secure: secure(c), maxAge: 60 * 60 * 24 * 30 })
  }
  const before = Number(c.req.query('after')) || 0
  await addMessage(DB, thread.id, 'shopper', message)
  let person = Boolean(thread.person)
  if (!person) {
    const available = settings.helper.on && AI && (await monthUsage(DB).then((u) => mayAnswer(u, settings.helper.monthlyPesos)).catch(() => false))
    const reply = available ? await answer(AI, DB, settings, await threadMessages(DB, thread.id)).catch((error) => { console.error('assistant failed', String(error)); return null }) : null
    person = reply?.person ?? true
    await addMessage(DB, thread.id, 'assistant', reply?.text ?? 'Thanks! The shop owner will answer you here.', reply?.products)
    if (person) await DB.prepare('UPDATE threads SET person = 1 WHERE id = ?').bind(thread.id).run()
  }
  return c.json({ person, messages: await chatMessages(c, thread, before) })
})

/* ---------- Setting up, and changing things later ---------- */

const owner = new Hono<App>()
owner.get('/setup/code', (c) => (c.get('settings').recovery.hash ? c.redirect('/admin/sign-in') : c.html(<CodePage ready={(c.env.SETUP_CODE ?? '').length >= 8} />)))
owner.post('/setup/unlock', async (c) => {
  if (c.get('settings').recovery.hash) return c.redirect('/admin/sign-in', 303)
  const result = await unlockSetup(c, (await form(c)).code ?? '')
  if (result === 'ok') return c.redirect('/setup', 303)
  return c.html(<CodePage ready={(c.env.SETUP_CODE ?? '').length >= 8} problem={result === 'wait' ? 'Too many tries. Please wait 15 minutes.' : 'That code is not right.'} />, 401)
})
owner.get('/admin/sign-in', (c) => (c.get('role') === 'owner' ? c.redirect('/admin') : c.get('settings').recovery.hash ? c.html(<SignInPage />) : c.redirect('/setup')))
owner.post('/admin/recover', async (c) => {
  const result = await useRecoveryCode(c, (await form(c)).code ?? '')
  if (result !== 'ok') return c.html(<SignInPage problem={result === 'wait' ? 'Too many tries. Please wait 15 minutes.' : 'That code is not right.'} />, 401)
  // A used code is spent: the owner gets a fresh one.
  const code = await newRecoveryCode(c)
  await signIn(c)
  return c.html(<RecoveryPage code={code} next="/admin/owner" />)
})
owner.post('/passkey/sign-in/start', async (c) => ((await allow(c, 'passkey', 30, 15)) ? c.json(await startSignIn(c)) : c.json({ problem: 'Too many tries. Please wait 15 minutes.' }, 429)))
owner.post('/passkey/sign-in/finish', async (c) => ((await finishSignIn(c, await c.req.json().catch(() => null))) ? c.json({ next: '/admin' }) : c.json({ problem: 'That did not match. Please try again.' }, 401)))

owner.use(async (c, next) => {
  if (c.get('role') || !OWNER_PATH.test(c.req.path)) return next()
  if (c.req.method !== 'GET') return c.text('Please sign in first.', 401)
  return c.redirect(c.get('settings').recovery.hash ? '/admin/sign-in' : '/setup/code')
})
// Before there is an owner, only the setup pages are available.
owner.use('/admin/*', async (c, next) => (c.get('role') === 'owner' ? next() : c.redirect('/setup', 303)))
owner.use('/admin', async (c, next) => (c.get('role') === 'owner' ? next() : c.redirect('/setup', 303)))

const nextStep = (step: Step) => `/setup/${stepNames[stepNames.indexOf(step) + 1] ?? 'open'}`
async function markDone(c: C, step: Step) {
  const { setup } = c.get('settings')
  if (!setup.done.includes(step)) { setup.done.push(step); await saveSetting(c.env.DB, 'setup', setup).run() }
}
const recoveryPage = async (c: C) => {
  const settings = c.get('settings')
  const setup = !settings.setup.open && !settings.setup.done.includes('open')
  const code = await newRecoveryCode(c)
  await signIn(c)
  if (setup) await markDone(c, 'owner')
  return c.html(<RecoveryPage code={code} next={setup ? '/setup/payments' : '/admin/owner'} />)
}
owner.post('/owner/code', recoveryPage)
owner.post('/passkey/add/start', async (c) => c.json(await startPasskey(c)))
owner.post('/passkey/add/finish', async (c) => ((await finishPasskey(c, await c.req.json().catch(() => null))) ? c.json({ ok: true }) : c.json({ problem: 'That did not work. Please try again.' }, 422)))

const TYPES: [string, (b: Uint8Array) => boolean][] = [
  ['image/png', (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47], ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['image/webp', (b) => String.fromCharCode(...b.slice(0, 4), ...b.slice(8, 12)) === 'RIFFWEBP'],
]
owner.post('/owner/image', async (c) => {
  if (Number(c.req.header('content-length') ?? 0) > 1_200_000) return c.json({ problem: 'That picture is too big.' }, 413)
  const bytes = new Uint8Array(await c.req.arrayBuffer())
  // Look at the file itself, not at what the browser says it is.
  const type = TYPES.find(([, is]) => is(bytes))?.[0]
  if (!type || bytes.length > 1_200_000) return c.json({ problem: 'Please choose a PNG, JPG or WebP picture.' }, 422)
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('')
  await c.env.DB.prepare('INSERT OR IGNORE INTO images VALUES (?, ?, ?)').bind(id, type, bytes.toBase64()).run()
  return c.json({ id })
})

const imageId = (value: string | undefined) => (/^[0-9a-f]{32}$/.test(value ?? '') || /^sample:[a-z]+$/.test(value ?? '') ? value! : '')
const pageLink = (value: string | undefined, host: RegExp) => {
  try { const url = new URL(value ?? ''); return url.protocol === 'https:' && host.test(url.hostname) ? url.href : null } catch { return value ? null : '' }
}
/** Each editable screen: how to read its form. It returns a sentence when something is wrong, after noting what was typed so the form can show it again. */
const SAVE: Partial<Record<Step, (c: C, f: Record<string, string>, s: Settings) => Promise<string | void>>> = {
  async shop(c, f, s) {
    const first = !s.setup.done.includes('look') && s.shop.kind !== f.kind
    s.shop = { name: text(f.name, 60), tagline: text(f.tagline, 90), kind: Object.hasOwn(KINDS, f.kind) ? f.kind : 'home', email: text(f.email, 120), phone: text(f.phone, 30), about: text(f.about, 400) }
    if (!f.name) return 'Your shop needs a name.'
    if (!f.phone && !f.email) return 'Add a mobile number or an email, so shoppers can reach you.'
    if (f.phone && !goodPhone(f.phone)) return 'Please check the mobile number.'
    if (first) s.theme = presetTheme(KINDS[s.shop.kind].preset)
    await c.env.DB.batch([saveSetting(c.env.DB, 'shop', s.shop), saveSetting(c.env.DB, 'theme', s.theme)])
  },
  async logo(c, f, s) {
    s.brand = { logo: imageId(f.logo), showName: f.showName === '1' || !f.logo, heroImage: imageId(f.heroImage), heroTitle: text(f.heroTitle, 90), heroText: text(f.heroText, 200), notice: text(f.notice, 120) }
    await saveSetting(c.env.DB, 'brand', s.brand).run()
  },
  async look(c, f, s) {
    // Without scripts the form cannot refill itself, so picking another look means taking it as it is.
    s.theme = parseTheme(f.live !== '1' && f.preset !== s.theme.preset ? { preset: f.preset } : f)
    await saveSetting(c.env.DB, 'theme', s.theme).run()
  },
  async payments(c, f, s) {
    const wallet = (id: string) => ({ on: f[`${id}.on`] === '1', name: text(f[`${id}.name`], 80), number: text(f[`${id}.number`], 40) })
    const p = { cod: f.cod === '1', gcash: wallet('gcash'), maya: wallet('maya'), bank: { ...wallet('bank'), bank: text(f['bank.bank'], 40) } }
    s.payments = p
    if (!p.cod && !p.gcash.on && !p.maya.on && !p.bank.on) return 'Choose at least one way to pay.'
    if ([p.gcash, p.maya, p.bank].some((w) => w.on && (!w.name || !w.number)) || (p.bank.on && !p.bank.bank)) return 'Fill in the account name and number for each one you switched on.'
    await saveSetting(c.env.DB, 'payments', p).run()
  },
  async delivery(c, f, s) {
    const fees = s.delivery.areas.map((_, i) => centavos(f[`fee.${i}`] || '0'))
    const freeOver = f.freeOver ? centavos(f.freeOver) : 0
    s.delivery = { areas: s.delivery.areas.map((a, i) => ({ ...a, on: f[`area.${i}`] === '1', fee: fees[i] ?? a.fee })), freeOver: freeOver ?? s.delivery.freeOver, time: text(f.time, 60) || '3 to 7 days', pickup: f.pickup === '1', pickupAddress: text(f.pickupAddress, 200) }
    if (fees.includes(null) || freeOver === null) return 'Please write the amounts as plain numbers, like 120.'
    if (!areasOf(s).length) return 'Choose at least one area, or let people pick up.'
    if (s.delivery.pickup && !s.delivery.pickupAddress) return 'Write where people can pick up.'
    await saveSetting(c.env.DB, 'delivery', s.delivery).run()
  },
  async helper(c, f, s) {
    const pesos = Number(f.monthlyPesos || 0)
    s.helper = { on: f.on === '1', greeting: text(f.greeting, 160), facts: text(f.facts, 3000), monthlyPesos: Number.isFinite(pesos) ? Math.min(5000, Math.max(0, Math.round(pesos))) : 0 }
    const facebook = pageLink(f.facebook, /(^|\.)(facebook|fb)\.com$/), instagram = pageLink(f.instagram, /(^|\.)instagram\.com$/), tiktok = pageLink(f.tiktok, /(^|\.)tiktok\.com$/)
    s.links = { ...s.links, facebook: text(f.facebook, 200), instagram: text(f.instagram, 200), tiktok: text(f.tiktok, 200) }
    if (facebook === null) return 'The Facebook address should look like https://facebook.com/yourshop.'
    if (instagram === null) return 'The Instagram address should look like https://instagram.com/yourshop.'
    if (tiktok === null) return 'The TikTok address should look like https://tiktok.com/@yourshop.'
    const page = facebook && (new URL(facebook).searchParams.get('id') ?? new URL(facebook).pathname.split('/').filter(Boolean).pop())
    if (f.messenger === '1' && !page) return 'Add your Facebook page first, so the button knows where to go.'
    s.links = { facebook, instagram, tiktok, messenger: f.messenger === '1' ? `https://m.me/${encodeURIComponent(page!)}` : '' }
    await c.env.DB.batch([saveSetting(c.env.DB, 'helper', s.helper), saveSetting(c.env.DB, 'links', s.links)])
  },
}

async function counts(db: D1Database) {
  return (await db.prepare('SELECT count(*) AS n, coalesce(sum(sample), 0) AS samples FROM products').first<{ n: number; samples: number }>())!
}
async function checklist(c: C, base: 'setup' | 'admin'): Promise<Check[]> {
  const s = c.get('settings')
  const { n, samples } = await counts(c.env.DB)
  const at = (step: string) => `/${base}/${step}`
  return [
    { ok: Boolean(s.shop.name), text: 'Name your shop', href: at('shop'), must: true },
    { ok: Boolean(s.recovery.hash), text: 'Set up your sign-in', href: at('owner'), must: true },
    { ok: n > 0, text: 'Add a product', href: at('products'), must: true },
    { ok: samples === 0, text: 'Replace the sample products with your own', href: base === 'admin' ? '/admin/products/import' : at('products') },
    { ok: Boolean(s.brand.logo), text: 'Add your logo', href: at('logo') },
    { ok: Boolean(s.links.facebook), text: 'Connect your Facebook page', href: at('helper') },
    { ok: Boolean(s.helper.facts), text: 'Tell the assistant about returns and custom orders', href: at('helper') },
  ]
}
function stepForm(step: Step, s: Settings, extra: { problem?: string; note?: string; setup?: boolean }) {
  const props = { settings: s, ...extra }
  if (step === 'shop') return <ShopForm {...props} />
  if (step === 'logo') return <LogoForm {...props} />
  if (step === 'look') return <LookForm {...props} />
  if (step === 'payments') return <PaymentsForm {...props} />
  if (step === 'delivery') return <DeliveryForm {...props} />
  return <HelperForm {...props} />
}
const imported = (c: C) => {
  const n = c.req.query('added')
  return n ? `${n} ${n === '1' ? 'product' : 'products'} saved.` : undefined
}

owner.get('/setup', (c) => {
  const { setup } = c.get('settings')
  return c.redirect(setup.done.includes('open') ? '/admin' : `/setup/${stepNames.find((s) => !setup.done.includes(s)) ?? 'open'}`)
})
owner.get('/setup/products/new', async (c) => c.html(<SetupPage step="products" settings={c.get('settings')}><ProductForm categories={await categories(c.env.DB)} setup /></SetupPage>))
owner.post('/setup/products/new', async (c) => saveProduct(c, undefined, true))
owner.get('/setup/:step', async (c) => {
  const step = c.req.param('step') as Step
  const settings = c.get('settings')
  if (!stepNames.includes(step)) return c.notFound()
  if (settings.setup.done.includes('open')) return c.redirect('/admin')
  let content
  if (step === 'owner') content = <OwnerForm setup passkeys={await countPasskeys(c)} hasOwner={Boolean(settings.recovery.hash)} />
  else if (step === 'open') content = <OpenStep checks={await checklist(c, 'setup')} open={settings.setup.open} />
  else if (step === 'products') { const { n, samples } = await counts(c.env.DB); content = <ProductsStep settings={settings} count={n} samples={samples} note={imported(c)} setup /> }
  else content = stepForm(step, settings, { setup: true })
  return c.html(<SetupPage step={step} settings={settings}>{content}</SetupPage>)
})
owner.post('/setup/:step', async (c) => {
  const step = c.req.param('step') as Step
  const settings = c.get('settings')
  if (!stepNames.includes(step) || step === 'owner') return c.notFound()
  if (step === 'open') {
    if ((await checklist(c, 'setup')).some((k) => k.must && !k.ok)) return c.redirect('/setup/open', 303)
    settings.setup.open = true
  } else {
    const problem = await SAVE[step]?.(c, await form(c), settings)
    if (problem) return c.html(<SetupPage step={step} settings={settings}>{stepForm(step, settings, { setup: true, problem })}</SetupPage>, 422)
  }
  await markDone(c, step)
  return c.redirect(step === 'open' ? '/admin' : nextStep(step), 303)
})

const back = (c: C) => (c.get('settings').setup.done.includes('open') ? '/admin/products' : '/setup/products')
owner.get('/owner/template.csv', () => new Response(`\uFEFF${TEMPLATE}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="products.csv"' } }))
owner.post('/owner/import', async (c) => {
  const file = (await c.req.formData()).get('file') as unknown
  const settings = c.get('settings')
  const setup = back(c).startsWith('/setup')
  const show = async (problem?: string, problems?: string[], note?: string) => {
    const { n, samples } = await counts(c.env.DB)
    const content = <ProductsStep settings={settings} count={n} samples={samples} problem={problem} problems={problems} note={note} setup={setup} />
    return c.html(setup ? <SetupPage step="products" settings={settings}>{content}</SetupPage> : <AdminPage section="products" settings={settings}>{content}</AdminPage>, problem ? 422 : 200)
  }
  if (!(file instanceof File) || !file.size) return show('Choose a file first.')
  if (file.size > 1_000_000) return show(`That file is too big. Use up to ${MAX_ROWS} products at a time.`)
  if (/\.xlsx?$/i.test(file.name)) return show('That is an Excel file. In Excel choose File, then Save As, then CSV, and upload that one.')
  const { products, problems } = readProducts(await file.text())
  const added = products.length ? await putProducts(c.env.DB, products) : 0
  return problems.length ? show(undefined, problems, added ? `${added} saved.` : undefined) : c.redirect(`${back(c)}?added=${added}`, 303)
})
owner.post('/owner/samples', async (c) => {
  // Never overwrite something the owner made themselves.
  const mine = new Set((await c.env.DB.prepare('SELECT slug FROM products WHERE sample = 0').all<{ slug: string }>()).results.map((r) => r.slug))
  await putProducts(c.env.DB, samplesFor(c.get('settings').shop.kind).filter((p) => !mine.has(slugify(p.title))), true)
  return c.redirect(back(c), 303)
})
owner.post('/owner/samples/remove', async (c) => { await c.env.DB.prepare('DELETE FROM products WHERE sample = 1').run(); return c.redirect(back(c), 303) })

/** Option rows arrive as option.0.name, option.0.price, option.0.stock and so on. Rows without a name are ignored. */
function readOptions(f: Record<string, string>): { options: NewOption[]; problem?: string } {
  const options: NewOption[] = []
  for (let i = 0; i < 60; i++) {
    const name = text(f[`option.${i}.name`], 60)
    if (!name) continue
    const [price, stock] = [f[`option.${i}.price`] ? centavos(f[`option.${i}.price`]) : undefined, Number(f[`option.${i}.stock`] || 0)]
    if (price === null) return { options, problem: `Please check the price of ${name}.` }
    if (!Number.isInteger(stock) || stock < 0 || stock > 1e6) return { options, problem: `Please check the stock of ${name}.` }
    if (options.some((o) => o.name.toLowerCase() === name.toLowerCase())) return { options, problem: `${name} is there twice.` }
    options.push({ name, price: price ?? null, stock })
  }
  return { options }
}
async function saveProduct(c: C, id: number | undefined, setup = false) {
  const f = await form(c)
  const { options, problem: optionProblem } = readOptions(f)
  const db = c.env.DB
  const [price, stock] = [centavos(f.price), Number(f.stock || 0)]
  const product: NewProduct = { title: text(f.title, 120), price: price ?? 0, stock, category: text(f.category, 40), description: text(f.description, 2000), image: imageId(f.image), visible: Number(f.visible === '1'), options }
  const taken = await db.prepare('SELECT id FROM products WHERE slug = ?').bind(slugify(product.title)).first<{ id: number }>()
  const problem = !product.title ? 'The product needs a name.' : price === null ? 'Please write the price as a plain number, like 450.' : !Number.isInteger(stock) || stock < 0 || stock > 1e6 ? 'Please check the stock number.' : taken && taken.id !== id ? 'You already have a product with that name.' : (optionProblem ?? '')
  if (problem) {
    const content = <ProductForm product={{ ...product, id }} options={options} categories={await categories(db)} problem={problem} setup={setup} />
    return c.html(setup ? <SetupPage step="products" settings={c.get('settings')}>{content}</SetupPage> : <AdminPage section="products" settings={c.get('settings')}>{content}</AdminPage>, 422)
  }
  if (id) await updateProduct(db, id, product)
  else await putProducts(db, [product])
  return c.redirect(`${setup ? '/setup' : '/admin'}/products?added=1`, 303)
}

/* ---------- The dashboard ---------- */

const badges = async (c: C) => ({ unread: await unreadCount(c.env.DB), newOrders: (await c.env.DB.prepare("SELECT count(*) AS n FROM orders WHERE status = 'new'").first<{ n: number }>())!.n })
const admin = async (c: C, section: any, children: any, preview = false, status: 200 | 422 = 200) =>
  c.html(<AdminPage section={section} settings={c.get('settings')} preview={preview} {...(await badges(c))}>{children}</AdminPage>, status)

owner.get('/admin', async (c) => {
  const db = c.env.DB
  // The month starts at midnight in the Philippines.
  const now = new Date(Date.now() + 8 * 3_600_000)
  const month = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - 8 * 3_600_000
  const [totals, low, threads] = await db.batch<any>([
    db.prepare("SELECT count(*) AS orders, coalesce(sum(total), 0) AS sales, (SELECT count(*) FROM orders WHERE status = 'new') AS waiting FROM orders WHERE created_at >= ? AND status <> 'cancelled'").bind(month),
    db.prepare('SELECT * FROM products WHERE visible = 1 AND stock <= 3 ORDER BY stock LIMIT 8'),
    db.prepare('SELECT * FROM threads WHERE unread > 0 AND closed = 0 ORDER BY person DESC, updated_at DESC LIMIT 6'),
  ])
  return admin(c, '', <Dashboard settings={c.get('settings')} totals={totals.results[0] as Totals} low={low.results as Product[]} threads={threads.results as Thread[]} todos={await checklist(c, 'admin')} />)
})
owner.post('/admin/open', async (c) => {
  const { setup } = c.get('settings')
  setup.open = (await form(c)).open === '1'
  await saveSetting(c.env.DB, 'setup', setup).run()
  return c.redirect('/admin', 303)
})
owner.post('/admin/sign-out', async (c) => { await signOut(c); return c.redirect('/', 303) })

owner.get('/admin/inbox/:id?', async (c) => {
  const db = c.env.DB
  const closed = c.req.query('closed') === '1'
  const channel = Object.hasOwn(CHANNELS, c.req.query('channel') ?? '') ? (c.req.query('channel') as Channel) : ''
  const id = Number(c.req.param('id'))
  if (id) await db.prepare('UPDATE threads SET unread = 0 WHERE id = ?').bind(id).run()
  const [threads, one] = await db.batch<any>([
    db.prepare("SELECT * FROM threads WHERE closed = ?1 AND (?2 = '' OR channel = ?2) ORDER BY updated_at DESC LIMIT 100").bind(Number(closed), channel), db.prepare('SELECT * FROM threads WHERE id = ?').bind(id || 0),
  ])
  const thread = one.results[0] as Thread | undefined
  if (id && !thread) return c.notFound()
  if (c.req.query('json')) return c.json({ messages: await threadMessages(db, id, Number(c.req.query('after')) || 0) })
  return admin(c, 'inbox', <InboxPage threads={threads.results as Thread[]} thread={thread} messages={thread ? await threadMessages(db, thread.id) : []} closed={closed} channel={channel} settings={c.get('settings')} />)
})
owner.post('/admin/inbox/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const reply = text((await form(c)).text, 2000)
  const thread = await c.env.DB.prepare("SELECT id FROM threads WHERE id = ? AND channel = 'chat'").bind(id).first()
  if (thread && reply) {
    await addMessage(c.env.DB, id, 'owner', reply)
    // Once the owner steps in, the assistant stays quiet.
    await c.env.DB.prepare('UPDATE threads SET person = 1, unread = 0 WHERE id = ?').bind(id).run()
  }
  return c.redirect(`/admin/inbox/${id}`, 303)
})
owner.post('/admin/inbox/:id/:what{person|close|delete}', async (c) => {
  const id = Number(c.req.param('id'))
  const what = c.req.param('what')
  const f = await form(c)
  if (what === 'delete') await c.env.DB.batch([c.env.DB.prepare('DELETE FROM messages WHERE thread_id = ?').bind(id), c.env.DB.prepare('DELETE FROM threads WHERE id = ?').bind(id)])
  else await c.env.DB.prepare(`UPDATE threads SET ${what === 'person' ? 'person' : 'closed'} = ? WHERE id = ?`).bind(Number((what === 'person' ? f.person : f.closed) === '1'), id).run()
  return c.redirect(what === 'person' ? `/admin/inbox/${id}` : '/admin/inbox', 303)
})

owner.get('/admin/orders', async (c) => {
  const show = c.req.query('show') ?? ''
  const where = show === 'all' ? '1' : show === 'done' ? "status = 'done'" : show === 'cancelled' ? "status = 'cancelled'" : "status IN ('new', 'packed', 'sent')"
  const orders = (await c.env.DB.prepare(`SELECT * FROM orders WHERE ${where} ORDER BY created_at DESC LIMIT 100`).all<Order>()).results
  const items = (await c.env.DB.prepare('SELECT * FROM order_items WHERE order_id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(orders.map((o) => o.id))).all<OrderItem>()).results
  return admin(c, 'orders', <OrdersPage orders={orders} items={items} filter={show} origin={new URL(c.req.url).origin} shopName={c.get('settings').shop.name} />)
})
owner.post('/admin/orders/:id', async (c) => {
  const f = await form(c)
  if (Object.hasOwn(STATUSES, f.status ?? '')) await setStatus(c.env.DB, c.req.param('id'), f.status as Status)
  if (f.paid) await c.env.DB.prepare('UPDATE orders SET paid = ? WHERE id = ?').bind(Number(f.paid === '1'), c.req.param('id')).run()
  return c.redirect('/admin/orders', 303)
})
owner.get('/admin/orders.csv', async (c) => {
  const { results } = await c.env.DB.prepare("SELECT o.*, (SELECT group_concat(qty || ' x ' || title || CASE WHEN option = '' THEN '' ELSE ' (' || option || ')' END, '; ') FROM order_items WHERE order_id = o.id) AS items FROM orders o ORDER BY created_at DESC LIMIT 5000").all<Order & { items: string }>()
  // A leading = + - or @ would run as a formula when the file is opened in Excel.
  const cell = (v: unknown) => `"${String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`
  const rows = results.map((o) => [o.number, new Date(o.created_at + 8 * 3_600_000).toISOString().slice(0, 16).replace('T', ' '), STATUSES[o.status], o.paid ? 'Paid' : 'Not paid', o.name, o.phone, o.email, o.address, o.area, o.items, o.payment, o.delivery / 100, o.total / 100, o.notes])
  const csv = [['Order', 'Date', 'Status', 'Payment', 'Name', 'Phone', 'Email', 'Address', 'Area', 'Items', 'Pays by', 'Delivery', 'Total', 'Notes'], ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  return new Response(`\uFEFF${csv}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="orders.csv"' } })
})

owner.get('/admin/products', async (c) => {
  const q = text(c.req.query('q')?.trim(), 80)
  const products = (await c.env.DB.prepare("SELECT * FROM products WHERE instr(lower(title || ' ' || category), lower(?)) ORDER BY id DESC LIMIT 500").bind(q).all<Product>()).results
  return admin(c, 'products', <ProductsPage products={products} q={q} note={imported(c)} />)
})
owner.get('/admin/products/import', async (c) => { const { n, samples } = await counts(c.env.DB); return admin(c, 'products', <ProductsStep settings={c.get('settings')} count={n} samples={samples} />) })
owner.get('/admin/products/new', async (c) => admin(c, 'products', <ProductForm categories={await categories(c.env.DB)} />))
owner.post('/admin/products/new', (c) => saveProduct(c, undefined))
owner.get('/admin/products/:id{\\d+}', async (c) => {
  const product = await c.env.DB.prepare('SELECT * FROM products WHERE id = ?').bind(Number(c.req.param('id'))).first<Product>()
  if (!product) return c.notFound()
  return admin(c, 'products', <><ProductForm product={product} options={await optionsOf(c.env.DB, [product.id])} categories={await categories(c.env.DB)} /><form method="post" action={`/admin/products/${product.id}/delete`} data-confirm={`Delete ${product.title} for good?`}><button class="link danger">Delete this product</button></form></>)
})
owner.post('/admin/products/:id{\\d+}', (c) => saveProduct(c, Number(c.req.param('id'))))
owner.post('/admin/products/:id{\\d+}/delete', async (c) => { await c.env.DB.prepare('DELETE FROM products WHERE id = ?').bind(Number(c.req.param('id'))).run(); return c.redirect('/admin/products', 303) })

owner.get('/admin/settings', (c) => {
  const s = c.get('settings')
  return admin(c, 'settings', <SettingsPage items={[
    ['/admin/shop', 'Your shop', s.shop.name], ['/admin/logo', 'Logo and picture', s.brand.logo ? 'Logo added' : 'No logo yet'], ['/admin/payments', 'Getting paid', payWays(s).map((w) => w.name).join(', ')],
    ['/admin/delivery', 'Delivery', areasOf(s).join(', ')], ['/admin/helper', 'Assistant and pages', s.helper.on ? `On, up to ${s.helper.monthlyPesos ? `₱${s.helper.monthlyPesos} a month` : 'the free amount'}` : 'Off'], ['/admin/owner', 'Signing in', 'Devices and recovery code'],
  ]} />)
})
owner.get('/admin/owner', async (c) => admin(c, 'settings', <OwnerForm passkeys={await countPasskeys(c)} hasOwner />))
owner.get('/admin/cost', async (c) => {
  const size = await c.env.DB.prepare('SELECT count(*) AS n FROM orders').all<{ n: number }>()
  return admin(c, 'cost', <CostPage usage={await monthUsage(c.env.DB)} settings={c.get('settings')} sizeMb={(size.meta.size_after ?? 0) / 1e6} orders={size.results[0].n} />)
})
const EDITABLE: Step[] = ['shop', 'logo', 'look', 'payments', 'delivery', 'helper']
owner.get('/admin/:step', async (c) => {
  const step = c.req.param('step') as Step
  if (!EDITABLE.includes(step)) return c.notFound()
  return admin(c, step === 'look' ? 'look' : 'settings', stepForm(step, c.get('settings'), { note: c.req.query('saved') ? 'Saved.' : undefined }), ['shop', 'logo', 'look'].includes(step))
})
owner.post('/admin/:step', async (c) => {
  const step = c.req.param('step') as Step
  if (!EDITABLE.includes(step)) return c.notFound()
  const problem = await SAVE[step]!(c, await form(c), c.get('settings'))
  if (problem) return admin(c, 'settings', stepForm(step, c.get('settings'), { problem }), ['shop', 'logo'].includes(step), 422)
  return c.redirect(`/admin/${step}?saved=1`, 303)
})

app.route('/', shop)
app.route('/', owner)
const notFound = (c: C) => shopPage(c, <section class="narrow"><h1>We could not find that page</h1><a class="button" href="/">Back to the shop</a></section>, { title: 'Not found' }, 404)
app.notFound(notFound)

await warmUp(app.fetch)

export default { fetch: app.fetch, email: async (message: ForwardableEmailMessage, env: Env) => receiveEmail(env.DB, message.raw, message.from) }

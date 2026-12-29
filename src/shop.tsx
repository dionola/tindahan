import { raw } from 'hono/html'
import type { Child } from 'hono/jsx'
import { deliveryFee, peso, STATUSES, type CartLine, type Option, type Order, type OrderItem, type Product, type Settings } from './data'
import { sampleUrl } from './samples'
import { themeAttributes, themeCss } from './theme'

export const imageUrl = (id: string) => `/image/${id}`
export function Shot({ product, eager }: { product: Pick<Product, 'title' | 'image'>; eager?: boolean }) {
  const { image, title } = product
  return (
    <div class="shot">
      {image.startsWith('sample:') ? <img src={sampleUrl(image.slice(7))} alt={title} loading={eager ? 'eager' : 'lazy'} />
        : image ? <img src={imageUrl(image)} alt={title} loading={eager ? 'eager' : 'lazy'} />
        : <span class="initial" aria-hidden="true">{title.slice(0, 1).toUpperCase()}</span>}
    </div>
  )
}
export function Mark({ settings }: { settings: Settings }) {
  const { shop, brand } = settings
  return (
    <a class="mark" href="/">
      <img data-live-src="logo" src={brand.logo ? imageUrl(brand.logo) : undefined} hidden={!brand.logo} alt={brand.showName ? '' : shop.name} />
      <span data-live="name" data-live-show="showName" hidden={Boolean(brand.logo) && !brand.showName}>{shop.name || 'Your shop'}</span>
    </a>
  )
}

type PageProps = { settings: Settings; title?: string; description?: string; cartCount?: number; q?: string; preview?: boolean; children?: Child }
export function ShopPage({ settings, title, description, cartCount = 0, q = '', preview, children }: PageProps) {
  const { shop, brand, theme } = settings
  const name = shop.name || 'Your shop'
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="en" {...themeAttributes(theme)}>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title ? `${title} | ${name}` : name}</title>
          <meta name="description" content={description ?? shop.tagline ?? name} />
          <meta name="theme-color" content={theme.bg} />
          {!settings.setup.open && <meta name="robots" content="noindex" />}
          <link rel="icon" href={brand.logo ? imageUrl(brand.logo) : '/icon.svg'} />
          <link rel="stylesheet" href="/build/fonts.css" />
          <link rel="stylesheet" href="/shop.css" />
          <style id="theme">{raw(themeCss(theme))}</style>
          <script type="module" src="/build/shop.js"></script>
        </head>
        <body>
          <a class="skip" href="#main">Skip to products</a>
          {preview && <p class="preview-bar">Only you can see this. Your shop is not open yet. <a href="/setup">Continue setting up</a></p>}
          <p class="notice" data-live="notice" hidden={!brand.notice}>{brand.notice}</p>
          <header class="top">
            <Mark settings={settings} />
            <form class="search" action="/" role="search">
              <input type="search" name="q" value={q} placeholder="Search" aria-label="Search products" maxlength={80} />
            </form>
            <a class="bag" href="/cart">Cart{cartCount > 0 && <b>{cartCount}</b>}</a>
          </header>
          <main id="main">{children}</main>
          <footer class="foot">
            <div>
              <strong data-live="name">{name}</strong>
              <p data-live="about" hidden={!shop.about}>{shop.about}</p>
            </div>
            <div>
              <p data-live="email" hidden={!shop.email}>{shop.email}</p>
              <p data-live="phone" hidden={!shop.phone}>{shop.phone}</p>
            </div>
            <nav aria-label="More"><a href="/info">Delivery and payment</a><a href="/contact">Contact us</a><a href="/privacy">Privacy</a>
              {(['facebook', 'instagram', 'tiktok'] as const).filter((l) => settings.links[l]).map((l) => <a href={settings.links[l]} rel="noopener" target="_blank">{{ facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok' }[l]}</a>)}
            </nav>
          </footer>
          <button type="button" class="chat-open button" data-chat-open hidden>Chat</button>
          <section class="chat" data-chat hidden aria-label="Chat with us">
            <header><strong>{name}</strong><button type="button" class="chat-close" data-chat-close aria-label="Close chat">×</button></header>
            <ol data-chat-messages aria-live="polite"><li class="assistant"><p>{settings.helper.greeting || 'Hi! What are you looking for?'}</p></li></ol>
            <form data-chat-form><input name="text" maxlength={500} required autocomplete="off" aria-label="Your message" placeholder="Write a message" /><button class="button">Send</button></form>
            <p>{settings.helper.on ? 'An assistant answers first. The shop can read this chat.' : 'The shop owner answers here.'}{settings.links.messenger && <> <a href={settings.links.messenger} target="_blank" rel="noopener">Message us on Facebook</a></>}</p>
          </section>
        </body>
      </html>
    </>
  )
}

export const ProductCard = ({ product }: { product: Product }) => (
  <a class="card" href={`/p/${product.slug}`}>
    <Shot product={product} />
    <span class="card-words">
      <span class="card-title">{product.title}</span>
      <span class="price">{product.price_varies ? 'From ' : ''}{peso(product.price)}</span>
      {product.stock === 0 && <span class="tag">Sold out</span>}
    </span>
  </a>
)

export function Home({ settings, products, groups, q, category, samples }: { samples?: boolean; settings: Settings; products: Product[]; groups: string[]; q: string; category: string }) {
  const { shop, brand } = settings
  const browsing = !q && !category
  return (
    <>
      {browsing && (
        <section class="hero">
          <div class="hero-words">
            <h1 data-live="heroTitle" data-live-empty={shop.tagline || shop.name || 'Welcome'}>{brand.heroTitle || shop.tagline || shop.name || 'Welcome'}</h1>
            <p data-live="heroText" hidden={!brand.heroText}>{brand.heroText}</p>
            <a class="button" href="#products">See what we have</a>
          </div>
          <div class={`hero-picture${brand.heroImage ? ' has-photo' : ''}`}>
            {brand.heroImage ? <img src={imageUrl(brand.heroImage)} alt="" /> : products.slice(0, 3).map((p) => <Shot product={p} eager />)}
          </div>
        </section>
      )}
      <section class="products" id="products">
        {q ? <h2>Results for “{q}”</h2> : <h2 class={browsing ? 'quiet' : ''}>{category || 'Everything'}</h2>}
        {samples && <p class="muted">Samples, so you can see the look. You add your own products later.</p>}
        {groups.length > 1 && (
          <nav class="groups" aria-label="Categories">
            <a href="/#products" aria-current={browsing ? 'true' : undefined}>All</a>
            {groups.map((g) => <a href={`/?category=${encodeURIComponent(g)}#products`} aria-current={g === category ? 'true' : undefined}>{g}</a>)}
          </nav>
        )}
        {products.length ? <div class="grid">{products.map((p) => <ProductCard product={p} />)}</div>
          : <p class="empty">{q ? 'Nothing matches that. Try one word, like “mug”.' : 'Products are on their way. Please check back soon.'}</p>}
      </section>
    </>
  )
}

export function ProductPage({ product, options, others, settings, problem }: { problem?: string; options: Option[]; product: Product; others: Product[]; settings: Settings }) {
  const left = product.stock
  const first = options.find((o) => o.stock > 0)
  const price = (o: Option) => o.price ?? product.price
  return (
    <>
      <article class="product">
        <Shot product={product} eager />
        <div class="product-words">
          <h1>{product.title}</h1>
          <p class="price big" data-price>{first && options.length > 1 && product.price_varies ? peso(price(first)) : peso(product.price)}</p>
          {product.description && <p class="description">{product.description}</p>}
          {left > 0 ? (
            <form method="post" action="/cart/add" class="buy">
              <input type="hidden" name="id" value={product.id} />
              {options.length > 0 && (
                <fieldset class="picks"><legend>Choose one</legend>{options.map((o) => (
                  <label class={o.stock ? '' : 'gone'}><input type="radio" name="option" value={o.id} required disabled={!o.stock} checked={o.id === first?.id} data-price={peso(price(o))} data-stock={o.stock} />{o.name}{product.price_varies ? <small>{peso(price(o))}</small> : null}{!o.stock && <small>Sold out</small>}</label>
                ))}</fieldset>
              )}
              <div class="buy-row"><label>Quantity <input type="number" name="qty" value="1" min="1" max={Math.min(first?.stock ?? left, 99)} required /></label>
              <button class="button">Add to cart</button></div>
            </form>
          ) : <p class="tag">Sold out</p>}
          {problem && <p class="problem" role="alert">{problem}</p>}
          {left > 0 && <p class="low" data-left hidden={(first?.stock ?? left) > 5}>Only {first?.stock ?? left} left</p>}
          <p class="muted">Delivered in {settings.delivery.time}. <a href="/info">Delivery and payment</a></p>
        </div>
      </article>
      {others.length > 0 && <section class="products"><h2>You might also like</h2><div class="grid">{others.map((p) => <ProductCard product={p} />)}</div></section>}
    </>
  )
}

export function CartPage({ lines, settings }: { lines: CartLine[]; settings: Settings }) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  if (!lines.length) return <section class="narrow"><h1>Your cart is empty</h1><a class="button" href="/#products">See what we have</a></section>
  const short = lines.some((l) => l.qty > l.stock)
  return (
    <section class="narrow">
      <h1>Your cart</h1>
      <ul class="lines">
        {lines.map((l) => (
          <li>
            <Shot product={l} />
            <div><a href={`/p/${l.slug}`}>{l.title}</a>{l.option && <span>{l.option}</span>}<span class="muted">{peso(l.price)} each</span>{l.qty > l.stock && <span class="problem">{l.stock ? `Only ${l.stock} left` : 'Sold out'}</span>}</div>
            <form method="post" action="/cart/set">
              <input type="hidden" name="key" value={l.key} />
              <input type="number" name="qty" value={l.qty} min="0" max="99" aria-label={`Quantity of ${[l.title, l.option].filter(Boolean).join(', ')}`} data-submit />
              <button class="plain">Update</button>
            </form>
            <span class="price">{peso(l.price * l.qty)}</span>
          </li>
        ))}
      </ul>
      <p class="total"><span>Subtotal</span><b>{peso(subtotal)}</b></p>
      {settings.delivery.freeOver > subtotal && <p class="muted">Add {peso(settings.delivery.freeOver - subtotal)} more for free delivery.</p>}
      {short ? <p class="problem">Change the quantities marked above to continue.</p> : <a class="button wide" href="/checkout">Check out</a>}
    </section>
  )
}

export const payWays = ({ payments: p }: Settings) => [
  p.cod && { id: 'cod', name: 'Cash on delivery', wallet: null },
  p.gcash.on && { id: 'gcash', name: 'GCash', wallet: p.gcash },
  p.maya.on && { id: 'maya', name: 'Maya', wallet: p.maya },
  p.bank.on && { id: 'bank', name: `Bank transfer (${p.bank.bank})`, wallet: p.bank },
].filter((w) => w !== false)
export const PICKUP = 'Pick up'
export const areasOf = ({ delivery }: Settings) => [...delivery.areas.filter((a) => a.on).map((a) => a.name), ...(delivery.pickup ? [PICKUP] : [])]

export function CheckoutPage({ lines, settings, values = {}, problem, orderId }: { lines: CartLine[]; settings: Settings; values?: Record<string, string>; problem?: string; orderId: string }) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  const areas = areasOf(settings)
  const ways = payWays(settings)
  const area = areas.includes(values.area) ? values.area : areas[0]
  const fee = area === PICKUP ? 0 : deliveryFee(settings.delivery, area, subtotal)
  return (
    <section class="narrow">
      <h1>Check out</h1>
      {problem && <p class="problem" role="alert">{problem}</p>}
      <form method="post" action="/checkout" class="fields" data-checkout={subtotal}>
        <input type="hidden" name="order" value={orderId} />
        <label>Your name<input name="name" autocomplete="name" value={values.name} required maxlength={80} /></label>
        <label>Mobile number<input name="phone" type="tel" autocomplete="tel" value={values.phone} required maxlength={20} placeholder="0917 123 4567" /></label>
        <label>Email <small>Optional</small><input name="email" type="email" autocomplete="email" value={values.email} maxlength={120} /></label>
        <label>Deliver to
          <select name="area">{areas.map((a) => <option value={a} data-fee={a === PICKUP ? 0 : deliveryFee(settings.delivery, a, subtotal)} selected={a === area}>{a === PICKUP ? `Pick up at ${settings.delivery.pickupAddress}` : a}</option>)}</select>
        </label>
        <label data-address hidden={area === PICKUP}>Full address<textarea name="address" autocomplete="street-address" rows={3} maxlength={300} required={area !== PICKUP} placeholder="House number, street, barangay, city">{values.address}</textarea></label>
        <label>Notes <small>Optional</small><textarea name="notes" rows={2} maxlength={300}>{values.notes}</textarea></label>
        <fieldset><legend>How would you like to pay?</legend>
          {ways.map((w, i) => <label class="choice"><input type="radio" name="payment" value={w.id} checked={values.payment ? values.payment === w.id : i === 0} required />{w.name}</label>)}
        </fieldset>
        <div class="totals">
          <p><span>Items</span><span>{peso(subtotal)}</span></p>
          <p><span>Delivery</span><span data-fee-shown>{fee ? peso(fee) : 'Free'}</span></p>
          <p class="total"><span>Total</span><b data-total-shown>{peso(subtotal + fee)}</b></p>
        </div>
        <button class="button wide">Place order</button>
        <p class="muted">We use these details only to deliver this order. <a href="/privacy">Privacy</a></p>
      </form>
    </section>
  )
}

export function OrderPage({ order, items, settings }: { order: Order; items: OrderItem[]; settings: Settings }) {
  const way = payWays(settings).find((w) => w.id === order.payment)
  return (
    <section class="narrow">
      <h1>{order.status === 'cancelled' ? 'This order was cancelled' : `Thank you, ${order.name.split(' ')[0]}`}</h1>
      <p>Order {order.number}. Keep this page: it is where you can check on your order.</p>
      {order.status !== 'cancelled' && <ol class="progress">{(['new', 'packed', 'sent', 'done'] as const).map((s, i, all) => <li aria-current={s === order.status ? 'step' : undefined} class={i <= all.indexOf(order.status as 'new') ? 'reached' : ''}>{s === 'new' ? 'Received' : STATUSES[s]}</li>)}</ol>}
      {way?.wallet && !order.paid && order.status !== 'cancelled' && (
        <div class="pay">
          <h2>Send {peso(order.total)}</h2>
          <p>To <b>{way.wallet.number}</b> ({way.wallet.name}) by {way.name}. Put <b>{order.number}</b> in the message so we can match it.</p>
        </div>
      )}
      {Boolean(order.paid) && <p class="tag">Payment received</p>}
      <ul class="summary">{items.map((i) => <li><span>{i.qty} × {i.title}{i.option && `, ${i.option}`}</span><span>{peso(i.price * i.qty)}</span></li>)}<li><span>Delivery</span><span>{order.delivery ? peso(order.delivery) : 'Free'}</span></li><li class="total"><span>Total</span><b>{peso(order.total)}</b></li></ul>
      <p class="muted">{order.area === PICKUP ? `Pick up at ${settings.delivery.pickupAddress}` : `${order.address}, ${order.area}`}</p>
      {(settings.shop.phone || settings.shop.email) && <p class="muted">Questions? {[settings.shop.phone, settings.shop.email].filter(Boolean).join(' or ')}</p>}
    </section>
  )
}

export function InfoPage({ settings }: { settings: Settings }) {
  const { delivery } = settings
  return (
    <section class="narrow">
      <h1>Delivery and payment</h1>
      <h2>Delivery</h2>
      <p>Orders usually arrive in {delivery.time}.{delivery.freeOver > 0 && ` Delivery is free from ${peso(delivery.freeOver)}.`}</p>
      <ul class="summary">{delivery.areas.filter((a) => a.on).map((a) => <li><span>{a.name}</span><span>{a.fee ? peso(a.fee) : 'Free'}</span></li>)}{delivery.pickup && <li><span>Pick up at {delivery.pickupAddress}</span><span>Free</span></li>}</ul>
      <h2>Ways to pay</h2>
      <ul class="summary">{payWays(settings).map((w) => <li>{w.name}</li>)}</ul>
    </section>
  )
}
export function PrivacyPage({ settings }: { settings: Settings }) {
  const { shop } = settings
  return (
    <section class="narrow">
      <h1>Privacy</h1>
      <p>When you order, {shop.name || 'this shop'} keeps your name, mobile number, address and what you bought, so the order can be delivered. Your email is kept only if you give it.</p>
      <p>Messages and chats are kept so the shop can answer them.{settings.helper.on && ' Chats are first answered by an AI model that runs on Cloudflare, so please do not write passwords or card numbers there.'}</p>
      <p>This site uses cookies only to remember your cart and your chat. There are no ads and no tracking.</p>
      <p>To see or delete your details, contact {[shop.email, shop.phone].filter(Boolean).join(' or ') || 'the shop'}.</p>
    </section>
  )
}
export function ContactPage({ settings, sent, problem, values = {} }: { settings: Settings; sent?: boolean; problem?: string; values?: Record<string, string> }) {
  const { shop, links } = settings
  if (sent) return <section class="narrow"><h1>Message sent</h1><p>{shop.name} will get back to you.</p><a class="button" href="/">Back to the shop</a></section>
  return (
    <section class="narrow">
      <h1>Contact us</h1>
      {(shop.phone || shop.email) && <p>{[shop.phone, shop.email].filter(Boolean).join(' or ')}</p>}
      {links.messenger && <p><a href={links.messenger} target="_blank" rel="noopener">Message us on Facebook</a></p>}
      {problem && <p class="problem" role="alert">{problem}</p>}
      <form method="post" class="fields">
        <label>Your name<input name="name" autocomplete="name" value={values.name} required maxlength={80} /></label>
        <label>Email or mobile number<input name="contact" value={values.contact} required maxlength={120} /></label>
        <label>Message<textarea name="text" rows={5} required maxlength={2000}>{values.text}</textarea></label>
        <label class="trap" aria-hidden="true">Leave this empty<input name="website" tabindex={-1} autocomplete="off" /></label>
        <button class="button">Send</button>
      </form>
    </section>
  )
}
export const SoonPage = ({ settings }: { settings: Settings }) => (
  <section class="narrow soon"><h1>{settings.shop.name || 'A new shop'}</h1><p>{settings.shop.name ? 'Opening soon.' : 'This shop is being set up.'}</p></section>
)

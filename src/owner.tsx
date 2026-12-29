import { raw } from 'hono/html'
import type { Child } from 'hono/jsx'
import { peso, STATUSES, type NewOption, type Order, type OrderItem, type Product, type Settings } from './data'
import { FREE_UNITS_A_DAY, type Usage } from './helper'
import { CHANNELS, type Message, type Thread } from './inbox'
import { PICKUP, Shot } from './shop'
import { samplesFor } from './samples'
import { COLOURS, FONTS, KINDS, OPTIONS, PRESETS, readabilityNotes, themeAttributes, themeVars, type PresetId, type Theme } from './theme'

export const STEPS = {
  shop: 'Your shop', logo: 'Logo and picture', look: 'Look', owner: 'Your sign-in', payments: 'Getting paid', delivery: 'Delivery', products: 'Products', helper: 'Answering shoppers', open: 'Open',
} as const
export type Step = keyof typeof STEPS
export const stepNames = Object.keys(STEPS) as Step[]

const pesos = (centavos: number) => (centavos ? String(centavos / 100) : '')
type FormProps = { settings: Settings; problem?: string; note?: string }
const Say = ({ problem, note }: { problem?: string; note?: string }) => <>{problem && <p class="problem" role="alert">{problem}</p>}{note && <p class="good" role="status">{note}</p>}</>
const Toggle = ({ name, on, children }: { name: string; on: boolean; children: Child }) => <label class="toggle"><input type="checkbox" name={name} value="1" checked={on} /><span>{children}</span></label>

function Shell({ title, children, wide }: { title: string; children: Child; wide?: boolean }) {
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="en">
        <head>
          <meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex" />
          <title>{title}</title>
          <link rel="icon" href="/icon.svg" /><link rel="stylesheet" href="/build/fonts.css" /><link rel="stylesheet" href="/owner.css" />
          <script type="module" src="/build/owner.js"></script>
        </head>
        <body class={wide ? 'wide' : ''}>{children}</body>
      </html>
    </>
  )
}

const Preview = ({ path = '/' }: { path?: string }) => (
  <aside class="preview" aria-label="Preview of your shop">
    <div class="preview-switch" role="group" aria-label="Preview size"><button type="button" data-size="desktop" aria-pressed="true">Computer</button><button type="button" data-size="phone" aria-pressed="false">Phone</button></div>
    <div class="screen"><iframe src={path} title="Your shop"></iframe></div>
  </aside>
)

export function SetupPage({ step, settings, children }: { step: Step; settings: Settings; children: Child }) {
  const at = stepNames.indexOf(step)
  const next = stepNames.find((s) => !settings.setup.done.includes(s)) ?? 'open'
  return (
    <Shell title={`Set up: ${STEPS[step]}`} wide>
      <div class="setup">
        <main>
          <nav class="steps" aria-label="Setup steps">
            <p>Step {at + 1} of {stepNames.length}</p>
            <ol>{stepNames.map((s, i) => {
              const reach = settings.setup.done.includes(s) || i <= stepNames.indexOf(next)
              return <li class={settings.setup.done.includes(s) ? 'done' : ''}><a href={reach ? `/setup/${s}` : undefined} aria-current={s === step ? 'step' : undefined} title={STEPS[s]}><span class="sr">{STEPS[s]}</span></a></li>
            })}</ol>
          </nav>
          {children}
        </main>
        <Preview />
      </div>
    </Shell>
  )
}

const SECTIONS = { '': 'Home', inbox: 'Inbox', orders: 'Orders', products: 'Products', look: 'Look', settings: 'Settings', cost: 'Cost' } as const
export function AdminPage({ section, settings, unread = 0, newOrders = 0, preview, children }: { section: keyof typeof SECTIONS; settings: Settings; unread?: number; newOrders?: number; preview?: boolean; children: Child }) {
  return (
    <Shell title={`${SECTIONS[section]} | ${settings.shop.name}`} wide={preview}>
      <header class="bar">
        <a class="bar-name" href="/admin">{settings.shop.name || 'My shop'}</a>
        <nav aria-label="Admin">{Object.entries(SECTIONS).map(([id, name]) => <a href={`/admin${id && `/${id}`}`} aria-current={id === section ? 'page' : undefined}>{name}{id === 'inbox' && unread > 0 && <b>{unread}</b>}{id === 'orders' && newOrders > 0 && <b>{newOrders}</b>}</a>)}</nav>
        <a href="/" target="_blank">See my shop</a>
        <form method="post" action="/admin/sign-out"><button class="link">Sign out</button></form>
      </header>
      {preview ? <div class="setup"><main>{children}</main><Preview /></div> : <main class="page">{children}</main>}
    </Shell>
  )
}

export const CodePage = ({ problem, ready }: { problem?: string; ready: boolean }) => (
  <Shell title="Set up your shop"><main class="door">
    <h1>Let’s open your shop</h1>
    <p>It takes about 15 minutes. You can stop at any point and carry on later.</p>
    <Say problem={problem} />
    {ready ? <form method="post" action="/setup/unlock"><label>Setup code<input name="code" type="password" autocomplete="off" required autofocus /><small>The code you chose when you pressed Deploy.</small></label><button class="go">Start</button></form>
      : <p class="problem">This shop has no setup code yet. In Cloudflare, open this Worker, then Settings, then Variables and Secrets, and add a secret called SETUP_CODE with at least 8 characters.</p>}
  </main></Shell>
)
export const SignInPage = ({ problem }: { problem?: string }) => (
  <Shell title="Sign in"><main class="door">
    <h1>Welcome back</h1><Say problem={problem} />
    <button class="go" type="button" data-passkey="sign-in">Sign in with your fingerprint, face or phone</button><p class="problem" data-passkey-problem hidden></p>
    <details><summary>Use my recovery code</summary><form method="post" action="/admin/recover"><label>Recovery code<input name="code" autocomplete="off" required placeholder="XXXXX-XXXXX-XXXXX-XXXXX" /></label><button>Sign in</button></form></details>
  </main></Shell>
)
export const RecoveryPage = ({ code, next }: { code: string; next: string }) => (
  <Shell title="Your recovery code"><main class="door">
    <h1>Save this code</h1>
    <p>If you lose your phone or computer, this code is the only way back into your shop. Print it or write it down. It is shown once.</p>
    <p class="code" data-code>{code}</p>
    <div class="row"><button type="button" data-copy={code}>Copy</button><button type="button" data-print>Print</button></div>
    <form action={next}><label class="toggle"><input type="checkbox" required /><span>I have saved it somewhere safe</span></label><button class="go">Continue</button></form>
  </main></Shell>
)

const Go = ({ setup, label }: { setup?: boolean; label?: string }) => <button class="go">{label ?? (setup ? 'Save and continue' : 'Save')}</button>

export function ShopForm({ settings: { shop }, problem, note, setup }: FormProps & { setup?: boolean }) {
  return (
    <form method="post" class="stack" data-suggest={setup ? '1' : undefined}>
      <h1>{setup ? 'What is your shop called?' : 'Your shop'}</h1><Say problem={problem} note={note} />
      <label>Shop name<input name="name" value={shop.name} required maxlength={60} data-live="name" autofocus={setup} /></label>
      <label>One line about it<input name="tagline" value={shop.tagline} maxlength={90} placeholder="Bread worth waking up for" data-live="heroTitle" /></label>
      <fieldset><legend>What do you sell?</legend><div class="pills">{Object.entries(KINDS).map(([id, k]) => <label><input type="radio" name="kind" value={id} checked={shop.kind === id} />{k.name}</label>)}</div>{setup && <small>We use this to suggest a look and sample products.</small>}</fieldset>
      <label>Mobile number for shoppers<input name="phone" type="tel" value={shop.phone} maxlength={30} data-live="phone" /></label>
      <label>Email for shoppers<input name="email" type="email" value={shop.email} maxlength={120} data-live="email" /><small>Fill in at least one of these, so shoppers can reach you.</small></label>
      <label>Your story <small>Optional. Shown at the bottom of every page.</small><textarea name="about" rows={3} maxlength={400} data-live="about">{shop.about}</textarea></label>
      <Go setup={setup} />
    </form>
  )
}

const Upload = ({ name, value, label, help, max, live }: { name: string; value: string; label: string; help: string; max: number; live?: string }) => (
  <div class="upload" data-upload data-max={max}>
    <input type="hidden" name={name} value={value} data-live-src={live} />
    <img src={value && !value.startsWith('sample:') ? `/image/${value}` : undefined} hidden={!value || value.startsWith('sample:')} alt="" />
    <div><label class="file">{label}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" /></label><small>{help}</small><button type="button" class="link" data-remove hidden={!value}>Remove</button><p class="problem" hidden></p></div>
  </div>
)
export function LogoForm({ settings: { brand, shop }, problem, note, setup }: FormProps & { setup?: boolean }) {
  return (
    <form method="post" class="stack">
      <h1>{setup ? 'Do you have a logo?' : 'Logo and picture'}</h1><Say problem={problem} note={note} />
      <Upload name="logo" value={brand.logo} label="Choose a logo" help="PNG, JPG or SVG. A see-through background looks best. No logo? Your shop name is used instead." max={512} live="logo" />
      <Toggle name="showName" on={brand.showName}>Show the shop name next to the logo</Toggle>
      <Upload name="heroImage" value={brand.heroImage} label="Choose a big picture" help="Optional. A photo of your products or your place, for the top of the home page." max={1600} live="heroImage" />
      <label>Welcome words<input name="heroTitle" value={brand.heroTitle} maxlength={90} placeholder={shop.tagline || shop.name} data-live="heroTitle" /></label>
      <label>A little more <small>Optional</small><textarea name="heroText" rows={2} maxlength={200} data-live="heroText">{brand.heroText}</textarea></label>
      <label>Announcement bar <small>Optional</small><input name="notice" value={brand.notice} maxlength={120} placeholder="Free delivery this weekend" data-live="notice" /></label>
      <Go setup={setup} />
    </form>
  )
}

const vars = (theme: Theme) => Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(';')
const Swatch = ({ id, name }: { id: PresetId; name: string }) => {
  const theme = { preset: id, ...PRESETS[id].theme }
  return <span class="mini" style={vars(theme)} {...themeAttributes(theme)}><span class="mini-top"><b>{name}</b></span><span class="mini-hero"><i></i></span><span class="mini-cards"><i></i><i></i><i></i></span></span>
}
export function LookForm({ settings: { theme, brand, shop }, problem, note, setup }: FormProps & { setup?: boolean }) {
  const LABELS = { header: 'Top of the page', tone: 'Top bar colour', hero: 'Welcome area', card: 'Product frames', button: 'Buttons', photo: 'Product photos', spacing: 'Space between things', caps: 'Headings' }
  const suggested = KINDS[shop.kind]?.preset
  const presets = (Object.keys(PRESETS) as PresetId[]).sort((a, b) => Number(b === suggested) - Number(a === suggested))
  return (
    <form method="post" class="stack" data-look>
      <h1>{setup ? 'Pick a look' : 'Look'}</h1><Say problem={problem} note={note} />
      <p>Start with the one that feels closest. Then change anything you like and watch the preview.</p>
      <div class="presets">{presets.map((id) => <label><input type="radio" name="preset" value={id} checked={theme.preset === id} /><Swatch id={id} name={PRESETS[id].name} /><span class="preset-words"><b>{PRESETS[id].name}</b>{id === suggested && <em>Suggested</em>}<small>{PRESETS[id].vibe}</small></span></label>)}</div>
      <details open><summary>Colours</summary>
        <div class="colours">{Object.entries(COLOURS).map(([key, name]) => <label>{name}<input type="color" name={key} value={theme[key as keyof typeof COLOURS]} /></label>)}</div>
        {brand.logo && <button type="button" data-logo-colours={`/image/${brand.logo}`}>Use the colours in my logo</button>}
        <div data-notes>{readabilityNotes(theme).map((n) => <p class="hint">{n}</p>)}</div>
      </details>
      <details><summary>Lettering</summary>
        {(['heading', 'body'] as const).map((slot) => <fieldset><legend>{slot === 'heading' ? 'Headings' : 'Everything else'}</legend><div class="fonts">{Object.entries(FONTS).filter(([id]) => slot === 'heading' || !['abril-fatface', 'bagel-fat-one', 'reenie-beanie', 'vt323'].includes(id)).map(([id, f]) => <label style={`font-family:"${id}",${f.stack};font-weight:${slot === 'heading' ? f.weight : 400}`}><input type="radio" name={slot} value={id} checked={theme[slot] === id} />{f.name}</label>)}</div></fieldset>)}
        <Choice name="caps" label={LABELS.caps} theme={theme} />
      </details>
      <details><summary>Shapes and spacing</summary>
        <label>Corners<span class="range"><small>Sharp</small><input type="range" name="corners" min="0" max="32" value={theme.corners} /><small>Round</small></span></label>
        <Choice name="button" label={LABELS.button} theme={theme} /><Choice name="card" label={LABELS.card} theme={theme} /><Choice name="spacing" label={LABELS.spacing} theme={theme} />
      </details>
      <details><summary>Layout</summary>
        <Choice name="hero" label={LABELS.hero} theme={theme} /><Choice name="header" label={LABELS.header} theme={theme} /><Choice name="tone" label={LABELS.tone} theme={theme} /><Choice name="photo" label={LABELS.photo} theme={theme} />
        <label>Products side by side<span class="range"><small>2</small><input type="range" name="columns" min="2" max="5" value={theme.columns} /><small>5</small></span></label>
      </details>
      <div class="row"><Go setup={setup} label={setup ? 'Use this look' : 'Save'} /><button type="button" data-reset>Undo my changes to this look</button></div>
    </form>
  )
}
const Choice = ({ name, label, theme }: { name: keyof typeof OPTIONS; label: string; theme: Theme }) => (
  <fieldset><legend>{label}</legend><div class="pills">{Object.entries(OPTIONS[name]).map(([id, text]) => <label><input type="radio" name={name} value={id} checked={theme[name] === id} />{text}</label>)}</div></fieldset>
)

export function OwnerForm({ setup, passkeys, hasOwner }: { setup?: boolean; passkeys: number; hasOwner: boolean }) {
  return (
    <div class="stack">
      <h1>{setup ? 'Make it yours' : 'Signing in'}</h1>
      {hasOwner && <p class="good">{passkeys ? `You have ${passkeys} ${passkeys === 1 ? 'device' : 'devices'} set up.` : 'You sign in with your recovery code.'}</p>}
      <p>{setup && !hasOwner ? 'Next time, you will sign in with the same fingerprint, face or PIN that unlocks this device. There is no password to remember or lose.' : 'Add your phone as well as your computer, so you can get in from either.'}</p>
      <button class={hasOwner && setup ? '' : 'go'} type="button" data-passkey={hasOwner ? 'add' : 'create'}>{hasOwner ? 'Add this device' : 'Set up sign-in on this device'}</button>
      <p class="problem" data-passkey-problem hidden></p>
      <form method="post" action="/owner/code"><button class="link">{hasOwner ? 'Make a new recovery code' : 'This device cannot do that. Use a printed code instead'}</button></form>
      {setup && hasOwner && <a class="go" href="/setup/payments">Continue</a>}
      {!setup && <p class="hint">Sign-in belongs to this web address. If you move the shop to a new address, use your recovery code once and add your device again.</p>}
    </div>
  )
}

export function PaymentsForm({ settings: { payments: p }, problem, note, setup }: FormProps & { setup?: boolean }) {
  const wallet = (id: 'gcash' | 'maya' | 'bank', name: string) => (
    <div class="option"><Toggle name={`${id}.on`} on={p[id].on}>{name}</Toggle>
      <div class="inside">{id === 'bank' && <label>Bank<input name="bank.bank" value={p.bank.bank} maxlength={40} /></label>}<label>Account name<input name={`${id}.name`} value={p[id].name} maxlength={80} /></label><label>{id === 'bank' ? 'Account number' : 'Mobile number'}<input name={`${id}.number`} value={p[id].number} maxlength={40} inputmode="numeric" /></label></div></div>
  )
  return (
    <form method="post" class="stack">
      <h1>{setup ? 'How will people pay you?' : 'Getting paid'}</h1><Say problem={problem} note={note} />
      <div class="option"><Toggle name="cod" on={p.cod}>Cash on delivery</Toggle><p class="hint">Works right away. You collect when the order arrives.</p></div>
      {wallet('gcash', 'GCash')}{wallet('maya', 'Maya')}{wallet('bank', 'Bank transfer')}
      <p class="hint">For GCash, Maya and bank, shoppers see your details after ordering and send the money themselves. You mark the order as paid when it arrives. These details are shown to anyone who orders.</p>
      <Go setup={setup} />
    </form>
  )
}
export function DeliveryForm({ settings: { delivery: d }, problem, note, setup }: FormProps & { setup?: boolean }) {
  return (
    <form method="post" class="stack">
      <h1>{setup ? 'Where do you deliver?' : 'Delivery'}</h1><Say problem={problem} note={note} />
      <fieldset class="areas"><legend>Areas and what delivery costs</legend>{d.areas.map((a, i) => <div><Toggle name={`area.${i}`} on={a.on}>{a.name}</Toggle><label class="money"><span class="sr">Delivery fee for {a.name}</span><input name={`fee.${i}`} value={a.fee / 100} inputmode="decimal" /></label></div>)}</fieldset>
      <label>Free delivery from <small>Leave empty for never</small><span class="money"><input name="freeOver" value={pesos(d.freeOver)} inputmode="decimal" /></span></label>
      <label>How long it takes<input name="time" value={d.time} maxlength={60} required /></label>
      <div class="option"><Toggle name="pickup" on={d.pickup}>People can pick up for free</Toggle><div class="inside"><label>Where<input name="pickupAddress" value={d.pickupAddress} maxlength={200} /></label></div></div>
      <Go setup={setup} />
    </form>
  )
}
export function HelperForm({ settings: { helper: h, links: l }, problem, note, setup }: FormProps & { setup?: boolean }) {
  return (
    <form method="post" class="stack">
      <h1>{setup ? 'Who answers questions?' : 'Assistant and pages'}</h1><Say problem={problem} note={note} />
      <div class="option"><Toggle name="on" on={h.on}>Let the assistant answer first</Toggle><p class="hint">It answers from your products, delivery and payment settings, and passes the rest to you. Every chat lands in your inbox either way.</p>
        <div class="inside">
          <label>First words<input name="greeting" value={h.greeting} maxlength={160} placeholder="Hi! What are you looking for?" /></label>
          <label>Things it should know<textarea name="facts" rows={5} maxlength={3000} placeholder={'Returns are accepted within 7 days if unused.\nCustom cakes need 3 days notice.'}>{h.facts}</textarea><small>Returns, custom orders, opening hours. One per line.</small></label>
          <label>Most you want to spend on it each month, in pesos<input name="monthlyPesos" type="number" min="0" max="5000" step="1" value={h.monthlyPesos} /><small>0 means free only. The free amount is roughly 1,000 replies a day.</small></label>
        </div></div>
      <fieldset><legend>Your other pages</legend><small>Paste the web address. Links appear at the bottom of your shop.</small>
        <label>Facebook page<input name="facebook" type="url" value={l.facebook} placeholder="https://facebook.com/yourshop" /></label>
        <label>Instagram<input name="instagram" type="url" value={l.instagram} placeholder="https://instagram.com/yourshop" /></label>
        <label>TikTok<input name="tiktok" type="url" value={l.tiktok} placeholder="https://tiktok.com/@yourshop" /></label>
        <label class="toggle"><input type="checkbox" name="messenger" value="1" checked={Boolean(l.messenger)} /><span>Add a “Message us on Facebook” button</span></label>
      </fieldset>
      <Go setup={setup} />
    </form>
  )
}

export function ProductsStep({ settings, count, samples, problem, note, problems = [], setup }: FormProps & { count: number; samples: number; problems?: string[]; setup?: boolean }) {
  return (
    <div class="stack">
      <h1>{setup ? 'Add your products' : 'Add many at once'}</h1><Say problem={problem} note={note} />
      {problems.length > 0 && <div class="problem"><b>These rows were skipped:</b><ul>{problems.slice(0, 12).map((p) => <li>{p}</li>)}</ul>{problems.length > 12 && <p>And {problems.length - 12} more.</p>}</div>}
      <form method="post" action="/owner/import" enctype="multipart/form-data" class="option">
        <h2>Upload a spreadsheet</h2><p class="hint">From Excel or Google Sheets, save it as CSV. A product with the same name is updated, not added twice. For sizes or colours, use one row for each, with the same name. <a href="/owner/template.csv" download>Download the template</a></p>
        <input type="file" name="file" accept=".csv,text/csv" required aria-label="CSV file" /><button>Upload</button>
      </form>
      {setup && <a class="option" href="/setup/products/new"><h2>Add one by hand</h2><p class="hint">With a photo, price and stock.</p></a>}
      {samples > 0 ? <form method="post" action="/owner/samples/remove" class="option"><h2>{samples} sample products</h2><p class="hint">They use sample photos from the project. Remove them and add your own before you open.</p><button>Remove the samples</button></form>
        : <form method="post" action="/owner/samples" class="option"><h2>Try it with samples</h2><p class="hint">Six {KINDS[settings.shop.kind]?.name.toLowerCase()} examples, like “{samplesFor(settings.shop.kind)[0].title}”. You can remove them in one click.</p><button>Add samples</button></form>}
      {setup && <><p>{count ? `You have ${count} ${count === 1 ? 'product' : 'products'}.` : 'You can also do this later.'}</p><form method="post"><Go setup label="Continue" /></form></>}
    </div>
  )
}
export function ProductForm({ product: p, options = [], categories, problem, setup }: { options?: NewOption[]; product?: Partial<Product>; categories: string[]; problem?: string; setup?: boolean }) {
  return (
    <form method="post" class="stack">
      <h1>{p?.id ? p.title : 'New product'}</h1><Say problem={problem} />
      <Upload name="image" value={p?.image ?? ''} label="Choose a photo" help="Any phone photo works. We make it smaller for you." max={1200} />
      <label>Name<input name="title" value={p?.title} required maxlength={120} /></label>
      <div class="pair"><label>Price<span class="money"><input name="price" value={p?.price != null ? p.price / 100 : ''} required inputmode="decimal" /></span></label><label>How many you have<input name="stock" type="number" min="0" max="1000000" value={p?.stock ?? 1} /><small data-total hidden>Added up from the options below.</small></label></div>
      <details class="options" open={options.length > 0} data-options><summary>Sizes, colours or other options</summary>
        <p class="hint">Each one has its own stock. Leave a price empty to use the price above.</p>
        <div class="make" data-make hidden><label>Sizes<input data-sizes placeholder="Small, Medium, Large" /></label><label>Colours<input data-colours placeholder="Red, Blue" /></label><button type="button">Make the list</button></div>
        <div class="option-rows"><div class="option-head"><span>Option</span><span>Price</span><span>How many</span></div>
          {[...options, ...Array.from({ length: 3 }, () => null)].map((o, i) => <div class="option-row"><input name={`option.${i}.name`} value={o?.name} maxlength={60} aria-label={`Option ${i + 1}`} /><span class="money"><input name={`option.${i}.price`} value={o?.price != null && o.price !== p?.price ? o.price / 100 : ''} inputmode="decimal" aria-label={`Price of option ${i + 1}`} /></span><input name={`option.${i}.stock`} type="number" min="0" max="1000000" value={o?.stock} aria-label={`Stock of option ${i + 1}`} /></div>)}
        </div>
        <button type="button" class="link" data-more hidden>Add another</button>
      </details>
      <label>Category <small>Optional</small><input name="category" value={p?.category} maxlength={40} list="categories" /><datalist id="categories">{categories.map((c) => <option value={c} />)}</datalist></label>
      <label>Description <small>Optional</small><textarea name="description" rows={5} maxlength={2000}>{p?.description}</textarea></label>
      <Toggle name="visible" on={p?.visible !== 0}>Show it in the shop</Toggle>
      <div class="row"><Go label="Save product" /><a href={setup ? '/setup/products' : '/admin/products'}>Cancel</a></div>
    </form>
  )
}

export type Check = { ok: boolean; text: string; href: string; must?: boolean }
export function OpenStep({ checks, open }: { checks: Check[]; open: boolean }) {
  const blocked = checks.some((c) => c.must && !c.ok)
  return (
    <div class="stack"><h1>{open ? 'Your shop is open' : blocked ? 'Almost there' : 'Ready to open'}</h1>
      <ul class="checks">{checks.map((c) => <li class={c.ok ? 'ok' : ''}><a href={c.href}>{c.text}</a>{!c.ok && <small>{c.must ? 'Needed before opening' : 'Can wait'}</small>}</li>)}</ul>
      <form method="post"><button class="go" disabled={blocked}>{open ? 'Go to my dashboard' : 'Open my shop'}</button></form>
      <p class="hint">Before telling people, place one order yourself and see it arrive in your dashboard.</p></div>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "Dec 22, 8:05 PM", Philippine time. */
export const when = (at: number) => {
  const d = new Date(at + 8 * 3_600_000)
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCHours() % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${d.getUTCHours() < 12 ? 'AM' : 'PM'}`
}
export type Totals = { orders: number; sales: number; waiting: number }
export function Dashboard({ settings, totals, low, todos, threads }: { settings: Settings; totals: Totals; low: Product[]; todos: Check[]; threads: Thread[] }) {
  const left = todos.filter((t) => !t.ok)
  return (
    <>
      <h1>{totals.waiting ? `${totals.waiting} ${totals.waiting === 1 ? 'order' : 'orders'} to pack` : 'Nothing to pack right now'}</h1>
      <p>This month: {totals.orders} {totals.orders === 1 ? 'order' : 'orders'} worth {peso(totals.sales)}. {totals.waiting > 0 && <a href="/admin/orders">See orders</a>}</p>
      <form method="post" action="/admin/open" class="status"><span>Your shop is <b>{settings.setup.open ? 'open' : 'closed'}</b>.</span><button name="open" value={settings.setup.open ? '0' : '1'}>{settings.setup.open ? 'Close it for now' : 'Open it'}</button></form>
      <div class="columns">
        <section><h2>To do</h2>{left.length ? <ul class="checks">{left.map((t) => <li><a href={t.href}>{t.text}</a></li>)}</ul> : <p class="hint">All done.</p>}</section>
        <section><h2>Waiting for a reply</h2>{threads.length ? <ThreadList threads={threads} /> : <p class="hint">No unread messages.</p>}</section>
        <section><h2>Running low</h2>{low.length ? <ul class="plain-list">{low.map((p) => <li><a href={`/admin/products/${p.id}`}>{p.title}</a><span>{p.stock ? `${p.stock} left` : 'Sold out'}</span></li>)}</ul> : <p class="hint">Everything is in stock.</p>}</section>
      </div>
    </>
  )
}
const ThreadList = ({ threads, current }: { threads: Thread[]; current?: number }) => (
  <ul class="threads">{threads.map((t) => <li class={t.unread ? 'unread' : ''}><a href={`/admin/inbox/${t.id}`} aria-current={t.id === current ? 'true' : undefined}><b>{t.name || t.contact || `Shopper ${t.id}`}</b><span>{t.subject || CHANNELS[t.channel]}</span><small>{when(t.updated_at)}{t.person && t.channel === 'chat' ? ', wants a person' : ''}</small></a></li>)}</ul>
)
export function InboxPage({ threads, thread, messages, closed, channel, settings }: { threads: Thread[]; thread?: Thread; messages: Message[]; closed: boolean; channel: string; settings: Settings }) {
  const isEmail = thread?.contact.includes('@')
  const phone = thread && !isEmail && /\d{7}/.test(thread.contact.replace(/\D/g, '')) ? thread.contact.replace(/[^\d+]/g, '') : ''
  return (
    <>
      <div class="head"><h1>Inbox</h1><nav class="filters"><a href="/admin/inbox" aria-current={!closed && !channel ? 'true' : undefined}>All</a>{Object.entries(CHANNELS).map(([id, name]) => <a href={`/admin/inbox?channel=${id}`} aria-current={channel === id ? 'true' : undefined}>{name}</a>)}<a href="/admin/inbox?closed=1" aria-current={closed ? 'true' : undefined}>Finished</a></nav></div>
      <div class={`inbox${thread ? ' reading' : ''}`}>
        {threads.length ? <ThreadList threads={threads} current={thread?.id} /> : <p class="hint">Nothing here yet. Chats from your shop, messages from the contact form and emails all arrive on this page.</p>}
        {thread && (
          <section class="talk">
            <header><a class="back" href="/admin/inbox">All messages</a><h2>{thread.name || `Shopper ${thread.id}`}</h2><p class="hint">{CHANNELS[thread.channel]}{thread.contact && `, ${thread.contact}`}{thread.subject && `: ${thread.subject}`}</p></header>
            <ol class="messages" data-messages>{messages.map((m) => <li class={m.sender}><p>{m.text}</p><small>{m.sender === 'shopper' ? '' : m.sender === 'owner' ? 'You, ' : 'Assistant, '}{when(m.created_at)}</small></li>)}</ol>
            {thread.channel === 'chat' ? <form method="post" class="reply"><textarea name="text" rows={3} required maxlength={2000} aria-label="Your reply" placeholder="Your reply appears in their chat"></textarea><button class="go">Send</button></form>
              : <div class="row">{isEmail && <a class="go" href={`mailto:${thread.contact}?subject=${encodeURIComponent(`Re: ${thread.subject || settings.shop.name}`)}`}>Reply by email</a>}{phone && <><a class="go" href={`sms:${phone}`}>Text them</a><a href={`tel:${phone}`}>Call</a></>}</div>}
            <div class="row">
              {thread.channel === 'chat' && <form method="post" action={`/admin/inbox/${thread.id}/person`}><button class="link" name="person" value={thread.person ? '0' : '1'}>{thread.person ? 'Let the assistant answer again' : 'I will answer from here'}</button></form>}
              <form method="post" action={`/admin/inbox/${thread.id}/close`}><button class="link" name="closed" value={thread.closed ? '0' : '1'}>{thread.closed ? 'Move back to inbox' : 'Mark as finished'}</button></form>
              <form method="post" action={`/admin/inbox/${thread.id}/delete`} data-confirm="Delete this conversation for good?"><button class="link danger">Delete</button></form>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

const NEXT = { new: 'packed', packed: 'sent', sent: 'done' } as const
const NEXT_WORDS = { new: 'Mark as packed', packed: 'Mark as on the way', sent: 'Mark as delivered' }
export function OrdersPage({ orders, items, filter, origin, shopName }: { orders: Order[]; items: OrderItem[]; filter: string; origin: string; shopName: string }) {
  const update = (o: Order) => `Hi ${o.name.split(' ')[0]}! ${shopName}: order ${o.number} is ${({ new: 'received', packed: 'packed', sent: 'on the way', done: 'delivered', cancelled: 'cancelled' })[o.status]}. ${origin}/order/${o.id}`
  return (
    <>
      <div class="head"><h1>Orders</h1><nav class="filters">{[['', 'To do'], ['done', 'Delivered'], ['cancelled', 'Cancelled'], ['all', 'All']].map(([id, name]) => <a href={`/admin/orders${id && `?show=${id}`}`} aria-current={filter === id ? 'true' : undefined}>{name}</a>)}</nav><a href="/admin/orders.csv" download>Download all</a></div>
      {!orders.length && <p class="hint">No orders here.</p>}
      <ul class="orders">{orders.map((o) => (
        <li>
          <div><h2>{o.number} <span class={`chip ${o.status}`}>{STATUSES[o.status]}</span></h2><p>{when(o.created_at)}</p><p><b>{o.name}</b>, <a href={`tel:${o.phone}`}>{o.phone}</a></p><p>{o.area === PICKUP ? 'Will pick up' : `${o.address}, ${o.area}`}</p>{o.notes && <p class="note">“{o.notes}”</p>}</div>
          <div><ul class="plain-list">{items.filter((i) => i.order_id === o.id).map((i) => <li><span>{i.qty} × {i.title}{i.option && `, ${i.option}`}</span><span>{peso(i.price * i.qty)}</span></li>)}<li><span>Delivery</span><span>{peso(o.delivery)}</span></li><li><b>{o.payment === 'cod' ? 'Collect cash' : o.payment.toUpperCase()}</b><b>{peso(o.total)}</b></li></ul></div>
          <div class="actions">
            {o.status in NEXT && <form method="post" action={`/admin/orders/${o.id}`}><button class="go" name="status" value={NEXT[o.status as keyof typeof NEXT]}>{NEXT_WORDS[o.status as keyof typeof NEXT]}</button></form>}
            {o.status !== 'cancelled' && <form method="post" action={`/admin/orders/${o.id}`}><button name="paid" value={o.paid ? '0' : '1'}>{o.paid ? 'Paid. Undo' : 'Mark as paid'}</button></form>}
            <a href={`sms:${o.phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(update(o))}`}>Text an update</a><button type="button" class="link" data-copy={update(o)}>Copy the update</button>
            {(o.status === 'new' || o.status === 'packed') && <form method="post" action={`/admin/orders/${o.id}`} data-confirm={`Cancel order ${o.number}? The items go back in stock.`}><button class="link danger" name="status" value="cancelled">Cancel</button></form>}
          </div>
        </li>))}</ul>
    </>
  )
}
export function ProductsPage({ products, q, note }: { products: Product[]; q: string; note?: string }) {
  return (
    <>
      <div class="head"><h1>Products</h1><form><input type="search" name="q" value={q} placeholder="Find a product" aria-label="Find a product" /></form><a href="/admin/products/import">Add many</a><a class="go" href="/admin/products/new">Add a product</a></div>
      <Say note={note} />
      {!products.length && <p class="hint">{q ? 'Nothing matches that.' : 'No products yet.'}</p>}
      <ul class="stock">{products.map((p) => <li class={p.visible ? '' : 'off'}><Shot product={p} /><a href={`/admin/products/${p.id}`}><b>{p.title}</b><small>{[p.category, p.sample ? 'Sample' : '', p.visible ? '' : 'Hidden'].filter(Boolean).join(', ')}</small></a><span>{peso(p.price)}</span><span class={p.stock <= 3 ? 'low' : ''}>{p.stock ? `${p.stock} in stock` : 'Sold out'}</span></li>)}</ul>
    </>
  )
}
export const SettingsPage = ({ items }: { items: [string, string, string][] }) => (
  <><h1>Settings</h1><ul class="settings">{items.map(([href, name, about]) => <li><a href={href}><b>{name}</b><span>{about}</span></a></li>)}</ul></>
)
export function CostPage({ usage, settings, sizeMb, orders }: { usage: Usage; settings: Settings; sizeMb: number; orders: number }) {
  const share = Math.min(100, (usage.today / FREE_UNITS_A_DAY) * 100)
  return (
    <>
      <h1>{usage.pesos > 0 ? `About ₱${usage.pesos.toFixed(2)} this month` : 'Nothing so far this month'}</h1>
      <p>This is our own estimate of extra charges. Cloudflare bills in US dollars, so the bill is the final word.</p>
      <div class="meters">
        <section><h2>Assistant today</h2><meter min="0" max="100" value={share}></meter><p>{share.toFixed(0)}% of the free daily amount. {usage.replies} {usage.replies === 1 ? 'reply' : 'replies'} this month.</p><p class="hint">{settings.helper.monthlyPesos ? `After the free amount it may spend up to ₱${settings.helper.monthlyPesos} a month.` : 'Set to free only. When the free amount runs out, messages go straight to you until 8 AM.'} <a href="/admin/helper">Change</a></p></section>
        <section><h2>Storage</h2><meter min="0" max="500" value={sizeMb}></meter><p>{sizeMb.toFixed(1)} MB of 500 MB free, for products, photos, orders and messages.</p></section>
      </div>
      <h2>What it costs as you grow</h2>
      <table><thead><tr><th>Shop</th><th>Hosting</th><th>Assistant</th><th>A month</th></tr></thead><tbody>
        <tr><td>New or quiet</td><td>Free, up to 100,000 requests a day</td><td>Free, roughly 1,000 replies a day</td><td><b>₱0</b></td></tr>
        <tr><td>Busy</td><td>Cloudflare’s paid plan, about ₱320 ($5)</td><td>Free amount, then under ₱1 per 100 replies</td><td><b>₱320 and up</b></td></tr>
        <tr><td>Your own web address</td><td colspan={2}>Optional. Paid once a year to whoever sells you the name</td><td>Varies</td></tr>
      </tbody></table>
      <p class="hint">You have had {orders} {orders === 1 ? 'order' : 'orders'}. This shop takes no cut of any of them.</p>
    </>
  )
}

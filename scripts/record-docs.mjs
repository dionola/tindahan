// Records the pictures in docs/images and the owner's guide from a shop set up from scratch.
// Starts its own local Worker on a fresh database, so nothing in .wrangler/state is touched.
// Needs Playwright's Chromium (`pnpm exec playwright install chromium`) and cwebp (`brew install webp`).
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const HERE = new URL('..', import.meta.url).pathname
const STATE = '.wrangler/record-state', WORK = '.wrangler/record-work', CONFIG = 'wrangler.record.jsonc', PORT = '8793'
const BASE = `http://localhost:${PORT}`, CODE = 'local-setup-code'
const p = (...parts) => `${HERE}${parts.join('/')}`
const webp = (from, to, width) => {
  const args = ['-quiet', '-q', '82']
  if (width) args.push('-resize', String(width), '0')
  execFileSync('cwebp', [...args, from, '-o', p(to)])
}
const wrangler = (...args) => execFileSync('pnpm', ['exec', 'wrangler', ...args], { cwd: HERE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
const stop = (child) => { try { process.kill(-child.pid, 'SIGTERM') } catch {} }

for (const dir of [STATE, WORK]) await rm(p(dir), { recursive: true, force: true })
await mkdir(p(WORK), { recursive: true })
// No Cloudflare login here, so the chat goes to the owner. The recording puts the assistant's reply back in afterwards.
const config = (await readFile(p('wrangler.jsonc'), 'utf8')).split('\n').filter((line) => !line.includes('"ai"') && !line.includes('Used only for the chat assistant')).join('\n')
await writeFile(p(CONFIG), config)
execFileSync('node', ['scripts/build.mjs'], { cwd: HERE, stdio: 'inherit' })
wrangler('d1', 'migrations', 'apply', 'DB', '--local', '--persist-to', STATE, '-c', CONFIG)
const server = spawn('pnpm', ['exec', 'wrangler', 'dev', '--port', PORT, '--persist-to', STATE, '-c', CONFIG, '--var', `SETUP_CODE:${CODE}`], { cwd: HERE, detached: true, stdio: ['ignore', 'pipe', 'pipe'] })
let log = ''
server.stdout.on('data', (d) => (log += d))
server.stderr.on('data', (d) => (log += d))

let browser, ok = false
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`${BASE}/setup/code`).then((r) => r.ok || r.status === 302).catch(() => false)) break
    if (i === 59) throw new Error(`The local shop did not start.\n${log.slice(-2000)}`)
    await new Promise((r) => setTimeout(r, 500))
  }
  browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: BASE })
  context.setDefaultTimeout(12000)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => m.type() === 'error' && !/40[149]|422|429/.test(m.text()) && errors.push(m.text()))
  const shot = async (name, target = page) => {
    await target.waitForLoadState('networkidle').catch(() => {})
    await target.evaluate(() => document.fonts.ready).catch(() => {})
    await target.waitForTimeout(200)
    await target.screenshot({ path: p(WORK, `${name}.png`) })
  }
  const settlePreview = async () => {
    await page.frameLocator('iframe').locator('body').evaluate(() => document.fonts.ready).catch(() => {})
    await page.waitForTimeout(250)
  }
  const save = () => page.locator('main button.go').click()
  const heading = (text) => page.getByRole('heading', { level: 1, name: text }).waitFor()

  // A pretend fingerprint reader.
  const cdp = await context.newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } })


  // 1. A new shop: the setup code.
  await page.goto('/')
  await heading('Let’s open your shop')
  await shot('guide-code')
  await page.getByLabel('Setup code').fill(CODE)
  await page.getByRole('button', { name: 'Start' }).click()
  await heading('What is your shop called?')

  // 2. Name and kind.
  await page.getByLabel('Shop name').fill('Rise & Crumb')
  await page.getByLabel('One line about it').fill('Bread worth waking up for')
  await page.getByText('Food and baking').click()
  await save()
  await page.getByLabel('Mobile number for shoppers').fill('0917 555 0100')
  await save()

  // 3. Logo and big picture: real photos from the sample shelf.
  await heading('Do you have a logo?')
  const photo = async (name) => ({ name: `${name}.webp`, mimeType: 'image/webp', buffer: await readFile(p(`public/samples/${name}.webp`)) })
  await page.locator('input[type=file]').first().setInputFiles(await photo('cookie'))
  await page.locator('.upload img').first().waitFor()
  await page.locator('input[type=file]').nth(1).setInputFiles(await photo('loaf'))
  await page.locator('.upload img').nth(1).waitFor()
  await page.frameLocator('iframe').locator('.mark img').waitFor()
  await page.frameLocator('iframe').locator('.hero-picture.has-photo img').waitFor()
  await settlePreview()
  await shot('guide-logo')
  await save()

  // 4. Look: the food shop starts on Magazine. The same shot is the README's setup picture.
  await heading('Pick a look')
  assert.equal(await page.locator('input[name=preset]:checked').getAttribute('value'), 'magazine')
  await page.waitForLoadState('load')
  await page.frameLocator('iframe').locator('.card').nth(5).waitFor()
  await settlePreview()
  await page.locator('.setup > main').evaluate((m) => m.scrollTo(0, 0))
  await shot('guide-look')
  await save()

  // 5. Sign-in.
  await heading('Make it yours')
  await page.getByRole('button', { name: 'Set up sign-in on this device' }).click()
  await heading('Save this code')
  const recovery = await page.locator('[data-code]').textContent()
  assert.match(recovery, /^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/)
  await page.getByText('I have saved it somewhere safe').click()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 6. Payments and delivery.
  await heading('How will people pay you?')
  await page.getByText('GCash', { exact: true }).click()
  await save()
  await page.getByText('Fill in the account name and number').waitFor()
  await page.locator('input[name="gcash.name"]').fill('Sample Baker')
  await page.locator('input[name="gcash.number"]').fill('0917 555 0100')
  await shot('guide-payments')
  await save()
  await heading('Where do you deliver?')
  await page.getByText('Mindanao', { exact: true }).click()
  await page.getByLabel('Free delivery from').fill('1500')
  await shot('guide-delivery')
  await save()

  // 7. Products: samples, a spreadsheet with mistakes, and one by hand.
  await heading('Add your products')
  await page.getByRole('button', { name: 'Add samples' }).click()
  await page.getByText('You have 6 products.').waitFor()
  const csv = 'Name,Price,Stock,Category,Description\n"Ube pandesal, box of 10",₱180.00,20,Bread,Soft and purple\nBad row,free,1,,\n,20,1,,\n'
  await page.locator('input[name=file]').setInputFiles({ name: 'p.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) })
  await page.getByRole('button', { name: 'Upload' }).click()
  await page.getByText('Row 3 (Bad row): "free" is not a price.').waitFor()
  await page.getByText('You have 7 products.').waitFor()
  await settlePreview()
  await page.locator('.setup > main').evaluate((m) => m.scrollTo(0, 0))
  await shot('guide-products')
  await page.getByText('Add one by hand').click()
  await page.getByLabel('Name', { exact: true }).fill('Last cinnamon roll')
  await page.locator('input[name=price]').fill('95')
  await page.locator('input[name=stock]').fill('1')
  await page.getByRole('button', { name: 'Save product' }).click()
  await page.getByText('You have 8 products.').waitFor()
  await page.getByRole('button', { name: 'Continue' }).click()

  // 8. Assistant and pages.
  await heading('Who answers questions?')
  await page.getByLabel('Things it should know').fill('Returns are not possible for food, but we replace anything that arrives damaged if you message us the same day.\nCustom cakes need 3 days notice.')
  await page.getByLabel('Facebook page').fill('https://example.com/riseandcrumb')
  await save()
  await page.getByText('The Facebook address should look like').waitFor()
  await page.getByLabel('Facebook page').fill('https://facebook.com/riseandcrumb')
  await page.getByText('Add a “Message us on Facebook” button').click()
  await save()

  // 9. Open, with the preview showing the real shop.
  await heading('Ready to open')
  await settlePreview()
  await shot('guide-open')

  // The shopper's side, in its own browser.
  const visitor = await browser.newContext({ viewport: { width: 1440, height: 900 }, baseURL: BASE })
  visitor.setDefaultTimeout(12000)
  const shopper = await visitor.newPage()
  shopper.on('pageerror', (e) => errors.push(String(e)))
  await shopper.goto('/')
  await shopper.getByText('Opening soon.').waitFor()
  await page.getByRole('button', { name: 'Open my shop' }).click()
  await heading('Nothing to pack right now')

  // A misspelled search, a real order, the contact form and a chat.
  await shopper.goto('/?q=cinamon+rol')
  await shopper.locator('.card', { hasText: 'Last cinnamon roll' }).click()
  await shopper.getByText('Only 1 left').waitFor()
  const other = await browser.newContext({ baseURL: BASE })
  const second = await other.newPage()
  second.setDefaultTimeout(12000)
  for (const p of [shopper, second]) {
    await p.goto('/p/last-cinnamon-roll')
    await p.getByRole('button', { name: 'Add to cart' }).click()
    await p.getByRole('link', { name: 'Check out' }).click()
    await p.getByLabel('Your name').fill('Sam Cruz')
    await p.getByLabel('Mobile number').fill('0918 555 0123')
    await p.getByLabel('Full address').fill('12 Sample Street, Barangay Uno, Quezon City')
  }
  await shopper.getByLabel('Deliver to').selectOption('Visayas')
  await shopper.getByText('₱275').waitFor()
  await shopper.getByText('GCash').click()
  await Promise.all([shopper, second].map((p) => p.getByRole('button', { name: 'Place order' }).click()))
  await Promise.all([shopper, second].map((p) => p.waitForURL(/\/(order\/|cart)/)))
  const winner = shopper.url().includes('/order/') ? shopper : second
  await winner.getByText('Order 1001').waitFor()
  const orderUrl = winner.url()
  await other.close()

  await shopper.goto('/contact')
  await shopper.getByLabel('Your name').fill('Jo Reyes')
  await shopper.getByLabel('Email or mobile number').fill('jo@example.com')
  await shopper.getByLabel('Message', { exact: true }).fill('Do you bake for offices?')
  await shopper.getByRole('button', { name: 'Send' }).last().click()
  await shopper.getByText('Message sent').waitFor()

  await shopper.goto('/')
  await shopper.getByRole('button', { name: 'Chat' }).click()
  await shopper.getByLabel('Your message').fill('How much is delivery to Cebu?')
  await shopper.keyboard.press('Enter')
  await shopper.waitForFunction(() => document.querySelectorAll('.chat li').length >= 3 && !document.querySelector('.chat li:last-child').textContent.includes('…'), null, { timeout: 30000 })

  // The local Worker has no AI login, so its first reply is the hand-over. Put the assistant's real words in the recorded conversation.
  wrangler('d1', 'execute', 'DB', '--local', '--persist-to', STATE, '-c', CONFIG, '--command',
    "UPDATE messages SET text = 'Delivery to Visayas is ₱180.' WHERE sender = 'assistant' AND thread_id = (SELECT id FROM threads WHERE channel = 'chat' ORDER BY id DESC LIMIT 1)")

  await page.goto('/admin/inbox')
  await page.locator('.threads a', { hasText: 'Shop chat' }).click()
  await page.getByLabel('Your reply').fill('Hi! Yes, we send to Cebu every Tuesday.')
  await page.getByRole('button', { name: 'Send' }).click()
  await page.locator('.messages .owner').waitFor()
  await settlePreview()
  await shot('guide-inbox')
  // The README's wide inbox picture, 1440 by 700.
  await page.setViewportSize({ width: 1440, height: 700 })
  await page.goto('/admin/inbox')
  await page.locator('.threads a', { hasText: 'Shop chat' }).click()
  await page.locator('.messages .owner').waitFor()
  await shot('readme-inbox')
  await page.setViewportSize({ width: 1440, height: 900 })

  // Orders page with the new order waiting, then the order is cancelled so stock goes back.
  await page.goto('/admin/orders')
  await shot('guide-orders')
  await page.getByRole('button', { name: 'Mark as packed' }).click()
  await page.getByText('Packed', { exact: true }).waitFor()
  await page.locator('.actions .danger').click()
  await page.getByText('Press again to confirm.').click()
  await page.getByText('No orders here.').waitFor()

  // A product with sizes, with its option rows showing.
  await page.goto('/admin/products/new')
  await page.getByLabel('Name', { exact: true }).fill('Bakery shirt')
  await page.locator('input[name=price]').fill('350')
  await page.getByText('Sizes, colours or other options').click()
  await page.getByLabel('Sizes', { exact: true }).fill('Small, Large')
  await page.getByLabel('Colours', { exact: true }).fill('Red, Blue')
  await page.getByRole('button', { name: 'Make the list' }).click()
  await page.getByLabel('Price of option 4').fill('380')
  await page.getByLabel('Stock of option 4').fill('7')
  await page.getByLabel('Stock of option 2').fill('0')
  await page.locator('[data-options]').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot('guide-options')
  await page.getByRole('button', { name: 'Save product' }).click()
  await page.waitForURL(/\/admin\/products\?added=1$/)

  // A second order (two shirts, Large Blue), so the dashboard has one to pack at the end.
  await shopper.goto('/p/bakery-shirt')
  await shopper.locator('.picks label', { hasText: 'Large, Blue' }).click()
  await shopper.getByLabel('Quantity').fill('2')
  await shopper.getByRole('button', { name: 'Add to cart' }).click()
  await shopper.getByRole('link', { name: 'Check out' }).click()
  await shopper.getByLabel('Your name').fill('Sam Cruz')
  await shopper.getByLabel('Mobile number').fill('0918 555 0123')
  await shopper.getByLabel('Full address').fill('12 Sample Street, Barangay Uno, Quezon City')
  await shopper.getByRole('button', { name: 'Place order' }).click()
  await shopper.getByText('2 × Bakery shirt, Large, Blue').waitFor()

  // The dashboard.
  await page.goto('/admin')
  await settlePreview()
  await shot('guide-home')

  // The eight looks, on the same shop, in the Diurne suite's order.
  const looks = [['photo', 'Photo'], ['space', 'Minimal'], ['type', 'Big type'], ['magazine', 'Magazine'], ['ink', 'One ink'], ['paper', 'Paper'], ['collage', 'Collage'], ['screen', 'Screen']]
  // Each tile is 400 x 450 in the sheet: a 1440 x 1620 window fills it without cropping and shows the product cards too.
  await shopper.setViewportSize({ width: 1440, height: 1620 })
  for (const [id, name] of looks) {
    await page.goto('/admin/look')
    await page.locator(`.presets label:has(input[value="${id}"])`).click()
    await save()
    await page.waitForURL(/saved=1/)
    await shopper.goto('/')
    await shopper.waitForLoadState('networkidle')
    await shopper.evaluate(() => document.fonts.ready)
    await shopper.waitForTimeout(200)
    await shopper.screenshot({ path: p(WORK, `theme-${id}.png`) })
  }
  // Put the shop back on its suggested look.
  await page.goto('/admin/look')
  await page.locator('.presets label:has(input[value="magazine"])').click()
  await save()
  await page.waitForURL(/saved=1/)

  // The eight homes as one 4 x 2 sheet, 1600 x 900, as docs/images/looks.webp.
  const tiles = await Promise.all(looks.map(async ([id]) => `data:image/png;base64,${(await readFile(p(WORK, `theme-${id}.png`))).toString('base64')}`))
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
  await sheet.setContent(`<style>*{box-sizing:border-box}body{margin:0;display:grid;grid-template-columns:repeat(4,400px);grid-auto-rows:450px;background:#fff}img{width:100%;height:100%;object-fit:cover;object-position:top center;display:block}</style>${tiles.map((src) => `<img src="${src}">`).join('')}`)
  await sheet.evaluate(() => Promise.all([...document.images].map((img) => img.decode())))
  await sheet.screenshot({ path: p(WORK, 'looks.png') })
  await sheet.close()

  assert.deepEqual(errors, [])

  // Save the finished pictures.
  for (const name of ['code', 'logo', 'look', 'payments', 'delivery', 'products', 'open', 'options', 'orders', 'inbox', 'home']) {
    webp(p(WORK, `guide-${name}.png`), `docs/images/guide/${name}.webp`, 1100)
  }
  webp(p(WORK, 'guide-look.png'), 'docs/images/setup.webp')
  webp(p(WORK, 'looks.png'), 'docs/images/looks.webp')
  webp(p(WORK, 'readme-inbox.png'), 'docs/images/inbox.webp')
  ok = true
  console.log('Recorded docs/images/looks.webp, setup.webp, inbox.webp and 11 guide pictures.')
} finally {
  if (browser) await browser.close().catch(() => {})
  stop(server)
  await rm(p(CONFIG), { force: true })
  if (existsSync(p(STATE))) await rm(p(STATE), { recursive: true, force: true }).catch(() => {})
  if (!ok) console.error(log.slice(-1500))
}

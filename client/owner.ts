import { startAuthentication, startRegistration } from '@simplewebauthn/browser'
import { KINDS, parseTheme, presetTheme, readabilityNotes, themeAttributes, themeCss, type PresetId, type Theme } from '../src/theme'

const $ = <T extends Element>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector)
const $$ = <T extends Element>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)]
const send = (path: string, body: unknown = {}) => fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, data: await r.json() as any }))

/* ---------- The live preview: the real shop in a frame, changed in place ---------- */
const frame = $<HTMLIFrameElement>('.preview iframe')
const inFrame = () => frame?.contentDocument ?? null
function wear(doc: Document, theme: Theme) {
  $('#theme', doc)!.textContent = themeCss(theme)
  for (const [key, value] of Object.entries(themeAttributes(theme))) doc.documentElement.setAttribute(key, value)
}
function showInPreview() {
  const doc = inFrame()
  // The frame starts out blank; it calls this again once the shop has loaded.
  if (!doc || !$('#theme', doc)) return
  for (const input of $$<HTMLInputElement>('[data-live]')) for (const el of $$<HTMLElement>(`[data-live="${input.dataset.live}"]`, doc)) {
    const value = input.value.trim() || el.dataset.liveEmpty || ''
    el.textContent = value || (input.dataset.live === 'name' ? 'Your shop' : '')
    if (input.dataset.live !== 'name') el.hidden = !value
  }
  const logo = $<HTMLInputElement>('input[data-live-src=logo]')
  if (logo) {
    for (const img of $$<HTMLImageElement>('[data-live-src=logo]', doc)) { img.hidden = !logo.value; if (logo.value) img.src = `/image/${logo.value}` }
    const show = $<HTMLInputElement>('input[name=showName]')!.checked || !logo.value
    for (const el of $$<HTMLElement>('[data-live-show=showName]', doc)) el.hidden = !show
  }
  const hero = $<HTMLInputElement>('input[data-live-src=heroImage]')
  const picture = $<HTMLElement>('.hero-picture', doc)
  if (hero?.value && picture) {
    picture.classList.add('has-photo')
    const img = doc.createElement('img'); img.src = `/image/${hero.value}`; img.alt = ''
    picture.replaceChildren(img)
  }
  const suggest = $<HTMLInputElement>('[data-suggest] input[name=kind]:checked')
  if (suggest) wear(doc, presetTheme(KINDS[suggest.value].preset))
  const look = $<HTMLFormElement>('[data-look]')
  if (look) {
    const theme = parseTheme(Object.fromEntries(new FormData(look)))
    wear(doc, theme)
    $('[data-notes]')!.replaceChildren(...readabilityNotes(theme).map((note) => Object.assign(document.createElement('p'), { className: 'hint', textContent: note })))
  }
}
frame?.addEventListener('load', showInPreview)
if (inFrame()?.readyState === 'complete') showInPreview()
document.addEventListener('input', showInPreview)

function fit() {
  const screen = $<HTMLElement>('.screen')
  if (!frame || !screen) return
  const width = screen.dataset.size === 'phone' ? 390 : 1280
  const scale = Math.min(1, screen.clientWidth / width)
  frame.style.width = `${width}px`
  frame.style.height = `${screen.clientHeight / scale}px`
  frame.style.transform = `scale(${scale})`
}
for (const button of $$<HTMLButtonElement>('[data-size][type=button]')) button.addEventListener('click', () => {
  $<HTMLElement>('.screen')!.dataset.size = button.dataset.size
  for (const b of $$('[data-size][type=button]')) b.setAttribute('aria-pressed', String(b === button))
  fit()
})
addEventListener('resize', fit)
fit()

/* ---------- Look ---------- */
const look = $<HTMLFormElement>('[data-look]')
if (look) {
  look.append(Object.assign(document.createElement('input'), { type: 'hidden', name: 'live', value: '1' }))
  const fill = (values: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(values)) {
      const field = look.elements.namedItem(name)
      if (field instanceof RadioNodeList || field instanceof HTMLInputElement) field.value = String(value)
    }
    showInPreview()
  }
  const current = () => new FormData(look).get('preset') as PresetId
  for (const radio of $$<HTMLInputElement>('input[name=preset]', look)) radio.addEventListener('change', () => fill(presetTheme(current())))
  $('[data-reset]', look)!.addEventListener('click', () => fill(presetTheme(current())))
  $<HTMLButtonElement>('[data-logo-colours]', look)?.addEventListener('click', async (event) => {
    const img = new Image(); img.src = (event.currentTarget as HTMLElement).dataset.logoColours!
    await img.decode()
    const found = coloursIn(img)
    if (found.length) fill({ primary: found[0], ...(found[1] ? { accent: found[1] } : {}) })
  })
}
/** The strongest colours in a picture: common ones count more, greys count little. */
function coloursIn(img: HTMLImageElement): string[] {
  const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  const pen = canvas.getContext('2d', { willReadFrequently: true })!
  pen.drawImage(img, 0, 0, 64, 64)
  const { data } = pen.getImageData(0, 0, 64, 64)
  const groups = new Map<string, { n: number; rgb: number[] }>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue
    const rgb = [data[i], data[i + 1], data[i + 2]]
    const key = rgb.map((v) => v >> 5).join()
    const group = groups.get(key) ?? { n: 0, rgb: [0, 0, 0] }
    group.n++; rgb.forEach((v, k) => (group.rgb[k] += v)); groups.set(key, group)
  }
  const ranked = [...groups.values()].map(({ n, rgb }) => {
    const mean = rgb.map((v) => Math.round(v / n))
    return { mean, score: n * (0.08 + (Math.max(...mean) - Math.min(...mean)) / 255) * (Math.min(...mean) > 235 ? 0.02 : 1) }
  }).sort((a, b) => b.score - a.score)
  const far = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i])) > 90
  const picked: number[][] = []
  for (const { mean } of ranked) if (picked.length < 2 && picked.every((p) => far(p, mean))) picked.push(mean)
  return picked.map((c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''))
}

/* ---------- Pictures: made smaller here, so uploads are quick and storage lasts ---------- */
async function shrink(file: File, max: number): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url
    await img.decode()
    const [w, h] = [img.naturalWidth || max, img.naturalHeight || max]
    const scale = file.type === 'image/svg+xml' ? max / Math.max(w, h) : Math.min(1, max / Math.max(w, h))
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) })
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    for (const quality of [0.84, 0.7, 0.5]) {
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', quality))
      if (blob && blob.size < 500_000) return blob
    }
    return await new Promise((done) => canvas.toBlob((b) => done(b!), 'image/jpeg', 0.7))
  } finally { URL.revokeObjectURL(url) }
}
for (const box of $$<HTMLElement>('[data-upload]')) {
  const [value, picker] = [$<HTMLInputElement>('input[type=hidden]', box)!, $<HTMLInputElement>('input[type=file]', box)!]
  const [img, problem, remove] = [$<HTMLImageElement>('img', box)!, $<HTMLElement>('.problem', box)!, $<HTMLButtonElement>('[data-remove]', box)!]
  const set = (id: string) => { value.value = id; img.hidden = remove.hidden = !id; if (id) img.src = `/image/${id}`; showInPreview() }
  const upload = async () => {
    const file = picker.files?.[0]
    if (!file) return
    problem.hidden = true
    box.classList.add('busy')
    const save = box.closest('form')!.querySelector<HTMLButtonElement>('.go')!
    save.disabled = true
    try {
      const response = await fetch('/owner/image', { method: 'POST', body: await shrink(file, Number(box.dataset.max)) })
      const result = await response.json() as { id?: string; problem?: string }
      if (!result.id) throw new Error(result.problem)
      set(result.id)
    } catch (error) {
      problem.textContent = error instanceof Error && error.message.startsWith('P') ? error.message : 'This picture could not be opened. Try a PNG or JPG.'
      problem.hidden = false
    }
    box.classList.remove('busy')
    save.disabled = false
    picker.value = ''
  }
  picker.addEventListener('change', upload)
  // Someone quick may have chosen a file before this script was ready.
  void upload()
  remove.addEventListener('click', () => set(''))
}

/* ---------- Signing in ---------- */
for (const button of $$<HTMLButtonElement>('[data-passkey]')) button.addEventListener('click', async () => {
  const how = button.dataset.passkey!
  const problem = $<HTMLElement>('[data-passkey-problem]')!
  problem.hidden = true
  button.disabled = true
  try {
    const path = how === 'sign-in' ? '/passkey/sign-in' : '/passkey/add'
    const { ok, data } = await send(`${path}/start`)
    if (!ok) throw new Error(data.problem)
    const answer = how === 'sign-in' ? await startAuthentication({ optionsJSON: data }) : await startRegistration({ optionsJSON: data })
    const done = await send(`${path}/finish`, answer)
    if (!done.ok) throw new Error(done.data.problem)
    if (how === 'create') $<HTMLFormElement>('form[action="/owner/code"]')!.submit()
    else location.href = done.data.next ?? location.href
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    problem.textContent = name === 'InvalidStateError' ? 'This device is already set up.' : name === 'NotAllowedError' ? 'That was cancelled or took too long. Please try again.' : name === 'Error' && (error as Error).message ? (error as Error).message : 'This device could not do that. You can use a code instead.'
    problem.hidden = false
    button.disabled = false
  }
})

/* ---------- Small helpers ---------- */
for (const button of $$<HTMLElement>('[data-copy]')) button.addEventListener('click', async () => {
  const label = button.textContent
  await navigator.clipboard.writeText(button.dataset.copy!)
  button.textContent = 'Copied'
  setTimeout(() => (button.textContent = label), 1500)
})
$('[data-print]')?.addEventListener('click', () => print())
for (const form of $$<HTMLFormElement>('[data-confirm]')) {
  // Ask on the page itself: the first press changes the button, the second one does it.
  const button = $<HTMLButtonElement>('button', form)!
  form.addEventListener('submit', (event) => {
    if (button.dataset.sure) return
    event.preventDefault()
    button.dataset.sure = '1'
    const label = button.textContent
    button.textContent = `${form.dataset.confirm} Press again to confirm.`
    setTimeout(() => { delete button.dataset.sure; button.textContent = label }, 6000)
  })
}
const talk = $<HTMLElement>('[data-messages]')
if (talk) {
  talk.scrollTop = talk.scrollHeight
  const count = talk.children.length
  setInterval(async () => {
    if (document.hidden || $<HTMLTextAreaElement>('.reply textarea')?.value) return
    const { messages } = await fetch(`${location.pathname}?json=1`).then((r) => r.json()) as { messages: unknown[] }
    if (messages.length > count) location.reload()
  }, 8000)
}

/* ---------- Product options ---------- */
const options = $<HTMLElement>('[data-options]')
if (options) {
  const rows = $<HTMLElement>('.option-rows', options)!
  const form = options.closest('form')!
  const fields = (row: Element) => $$<HTMLInputElement>('input', row)
  const list = () => $$<HTMLElement>('.option-row', rows)
  const total = () => {
    const used = list().map(fields).filter(([name]) => name.value.trim())
    const stock = form.elements.namedItem('stock') as HTMLInputElement
    stock.readOnly = used.length > 0
    $<HTMLElement>('[data-total]', form)!.hidden = !used.length
    if (used.length) stock.value = String(used.reduce((sum, [, , n]) => sum + (Number(n.value) || 0), 0))
  }
  const add = () => {
    const row = list().at(-1)!.cloneNode(true) as HTMLElement
    const at = list().length
    fields(row).forEach((input, i) => { input.value = ''; input.name = `option.${at}.${['name', 'price', 'stock'][i]}`; input.setAttribute('aria-label', `${['Option', 'Price of option', 'Stock of option'][i]} ${at + 1}`) })
    rows.append(row)
    return row
  }
  const more = $<HTMLElement>('[data-more]', options)!
  const make = $<HTMLElement>('[data-make]', options)!
  more.hidden = make.hidden = false
  more.addEventListener('click', () => { if (list().length < 60) fields(add())[0].focus() })
  $('button', make)!.addEventListener('click', () => {
    const words = (selector: string) => $<HTMLInputElement>(selector, make)!.value.split(',').map((w) => w.trim()).filter(Boolean)
    const [sizes, colours] = [words('[data-sizes]'), words('[data-colours]')]
    const names = sizes.length && colours.length ? sizes.flatMap((s) => colours.map((c) => `${s}, ${c}`)) : [...sizes, ...colours]
    const have = new Set(list().map((row) => fields(row)[0].value.trim().toLowerCase()))
    for (const name of names) {
      if (have.has(name.toLowerCase())) continue
      const row = list().find((r) => !fields(r)[0].value) ?? (list().length < 60 ? add() : null)
      if (!row) break
      const [first, , stock] = fields(row)
      first.value = name; stock.value ||= '1'
    }
    total()
  })
  rows.addEventListener('input', total)
  total()
}

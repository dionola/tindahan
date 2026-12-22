// The shop works without this file. It only saves a page load here and there.
export {}
const peso = (c: number) => '₱' + (c / 100).toLocaleString('en-PH', { minimumFractionDigits: c % 100 ? 2 : 0 })

for (const input of document.querySelectorAll<HTMLInputElement>('[data-submit]')) {
  input.nextElementSibling?.setAttribute('hidden', '')
  input.addEventListener('change', () => input.form?.requestSubmit())
}
for (const pick of document.querySelectorAll<HTMLInputElement>('.picks input')) pick.addEventListener('change', () => {
  const stock = Number(pick.dataset.stock)
  document.querySelector('[data-price]')!.textContent = pick.dataset.price!
  const qty = pick.form!.elements.namedItem('qty') as unknown as HTMLInputElement
  qty.max = String(Math.min(stock, 99))
  if (Number(qty.value) > stock) qty.value = String(stock)
  const left = document.querySelector<HTMLElement>('[data-left]')!
  left.hidden = stock > 5
  left.textContent = `Only ${stock} left`
})
const form = document.querySelector<HTMLFormElement>('[data-checkout]')
if (form) {
  const area = form.elements.namedItem('area') as HTMLSelectElement
  const update = () => {
    const fee = Number(area.selectedOptions[0]?.dataset.fee ?? 0)
    const pickup = area.value === 'Pick up'
    const address = form.querySelector<HTMLElement>('[data-address]')!
    address.hidden = pickup
    address.querySelector('textarea')!.required = !pickup
    form.querySelector('[data-fee-shown]')!.textContent = fee ? peso(fee) : 'Free'
    form.querySelector('[data-total-shown]')!.textContent = peso(Number(form.dataset.checkout) + fee)
  }
  area.addEventListener('change', update)
  update()
  form.addEventListener('submit', () => form.querySelector('.button')!.setAttribute('disabled', ''))
}

/* ---------- Chat ---------- */
type Message = { id: number; sender: string; text: string; products: { slug: string; title: string; price: number; price_varies: number; image: string; drawing?: string }[] }
const box = document.querySelector<HTMLElement>('[data-chat]')
const opener = document.querySelector<HTMLElement>('[data-chat-open]')
if (box && opener && window.top === window) {
  const list = box.querySelector<HTMLElement>('[data-chat-messages]')!
  const chat = box.querySelector<HTMLFormElement>('[data-chat-form]')!
  const input = chat.elements.namedItem('text') as HTMLInputElement
  let last = 0
  let timer = 0
  const line = (sender: string, text: string) => {
    const item = document.createElement('li')
    item.className = sender
    item.append(Object.assign(document.createElement('p'), { textContent: text }))
    if (sender === 'owner') item.append(Object.assign(document.createElement('small'), { textContent: 'From the shop' }))
    list.append(item)
    list.scrollTop = list.scrollHeight
    return item
  }
  const show = (messages: Message[]) => {
    for (const m of messages) {
      if (m.id <= last) continue
      last = m.id
      const item = line(m.sender, m.text)
      for (const p of m.products) {
        const link = Object.assign(document.createElement('a'), { href: `/p/${p.slug}`, className: 'chat-find' })
        const picture = p.image && !p.image.startsWith('sample:') ? Object.assign(new Image(), { src: `/image/${p.image}`, alt: '' }) : document.createElement('i')
        if (p.drawing) picture.innerHTML = p.drawing // our own drawing, never something a person typed
        link.append(picture, Object.assign(document.createElement('span'), { textContent: p.title }), Object.assign(document.createElement('span'), { textContent: `${p.price_varies ? 'From ' : ''}${peso(p.price)}` }))
        item.append(link)
      }
    }
    list.scrollTop = list.scrollHeight
    if (last) sessionStorage.setItem('chat', String(last))
  }
  const refresh = async () => {
    const data = await fetch(`/chat?after=${last}`).then((r) => r.json()) as { person: boolean; messages: Message[] }
    show(data.messages)
    // Only a person can answer later, so only then is it worth asking again.
    clearInterval(timer)
    if (data.person) timer = window.setInterval(() => { if (!document.hidden && !box.hidden) void refresh() }, 10_000)
  }
  opener.hidden = false
  const label = opener.textContent
  const open = (yes: boolean) => { box.hidden = !yes; opener.hidden = yes; if (yes) { opener.textContent = label; void refresh(); input.focus() } else clearInterval(timer) }
  opener.addEventListener('click', () => open(true))
  box.querySelector('[data-chat-close]')!.addEventListener('click', () => { open(false); opener.focus() })
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { open(false); opener.focus() } })
  // The chat stays closed on the next page, so it never covers what someone is buying. The button says when the shop has replied.
  const seen = sessionStorage.getItem('chat')
  if (seen) void fetch(`/chat?after=${seen}`).then((r) => r.json()).then((data: { messages: Message[] }) => { if (box.hidden && data.messages.some((m) => m.sender === 'owner')) opener.textContent = 'New reply' }).catch(() => {})
  chat.addEventListener('submit', async (event) => {
    event.preventDefault()
    const text = input.value.trim()
    if (!text || chat.classList.contains('busy')) return
    chat.classList.add('busy')
    input.value = ''
    const [mine, waiting] = [line('shopper', text), line('assistant', '…')]
    try {
      const response = await fetch(`/chat?after=${last}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
      const data = await response.json() as { person: boolean; messages: Message[]; problem?: string }
      if (data.problem) throw new Error(data.problem)
      mine.remove(); waiting.remove()
      show(data.messages)
      if (data.person) void refresh()
    } catch (error) {
      waiting.firstElementChild!.textContent = error instanceof Error && !/fetch|JSON/.test(error.message) ? error.message : 'That did not send. Please try again.'
      input.value = text
    }
    chat.classList.remove('busy')
    input.focus()
  })
}

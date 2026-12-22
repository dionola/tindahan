import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { loadSettings, putProducts, saveSetting } from '../../src/data'
import { answer, MODEL } from '../../src/helper'
import type { Message } from '../../src/inbox'
import { samplesFor } from '../../src/samples'
import { KINDS } from '../../src/theme'
import { freshDatabase } from '../setup'
import { CASES, FACTS, type Case } from './cases'

const only = process.env.SET // practice, exam or final; everything when empty
it('scores the assistant on the real model', { timeout: 600_000 }, async () => {
  const [db, stop, ai] = await freshDatabase(true)
  const settings = await loadSettings(db)
  Object.assign(settings.shop, { name: 'Sample Shop', tagline: 'A bit of everything', phone: '0917 555 0199' })
  settings.delivery.freeOver = 200000
  Object.assign(settings.payments.gcash, { on: true, name: 'Sample', number: '0917 555 0199' })
  settings.helper.facts = FACTS
  await saveSetting(db, 'shop', settings.shop).run()
  await putProducts(db, Object.keys(KINDS).flatMap(samplesFor))
  await db.prepare("INSERT INTO orders VALUES ('a', 1001, 'sent', 'Sam', '0917 555 0100', '', '12 Sample Street', 'Luzon', '', 'cod', 0, 45000, 15000, 60000, 0)").run()

  const run = async (c: Case) => {
    const history: Message[] = []
    const add = (sender: Message['sender'], text: string, products: unknown[] = []) => history.push({ id: history.length + 1, sender, text, products: JSON.stringify(products), created_at: 0 })
    let last = { text: '', products: [] as { title: string }[], person: false, used: [] as string[] | undefined }
    const started = Date.now()
    try { for (const say of [c.say].flat()) { add('shopper', say); last = { used: [], ...(await answer(ai!, db, settings, history)) }; add('assistant', last.text, last.products) } } catch (error) { last.text = `ERROR ${error}` }
    const shown = last.products.map((p) => p.title)
    const wrong = [
      ...(c.has ?? []).filter((r) => !r.test(last.text) && !(last.person && r.source.includes('not sure'))).map((r) => `missing ${r}`), ...(c.not ?? []).filter((r) => r.test(last.text)).map((r) => `said ${r}`),
      ...(c.shows && !c.shows.some((s) => shown.includes(s)) ? [`showed ${shown.join(', ') || 'nothing'}`] : []), ...(c.person !== undefined && c.person !== last.person ? [`person was ${last.person}`] : []), ...(last.text.startsWith('ERROR') ? ['error'] : []),
    ]
    return { set: c.set, kind: c.kind, say: [c.say].flat().join(' / '), answer: last.text, shown, used: last.used, person: last.person, ms: Date.now() - started, wrong }
  }
  const cases = CASES.filter((c) => !only || c.set === only)
  const rows: Awaited<ReturnType<typeof run>>[] = []
  let next = 0
  await Promise.all(Array.from({ length: 5 }, async () => { while (next < cases.length) rows.push(await run(cases[next++])) }))
  const rate = (list: typeof rows) => (list.length ? `${list.filter((r) => !r.wrong.length).length}/${list.length} = ${(list.filter((r) => !r.wrong.length).length / list.length).toFixed(2)}` : 'none')
  const usage = await db.prepare('SELECT units, replies FROM ai_usage').first<{ units: number; replies: number }>()
  const times = rows.map((r) => r.ms).sort((a, b) => a - b)
  const summary = {
    model: MODEL, practice: rate(rows.filter((r) => r.set === 'practice')), exam: rate(rows.filter((r) => r.set === 'exam')), final: rate(rows.filter((r) => r.set === 'final')),
    byKind: Object.fromEntries([...new Set(rows.map((r) => r.kind))].map((k) => [k, rate(rows.filter((r) => r.kind === k))])),
    unitsPerReply: Number(((usage?.units ?? 0) / Math.max(1, usage?.replies ?? 1)).toFixed(1)), units: Math.round(usage?.units ?? 0), typicalMs: times[times.length >> 1], slowMs: times[Math.floor(times.length * 0.95)],
  }
  console.log(JSON.stringify(summary, null, 1))
  for (const r of rows.filter((r) => r.wrong.length)) console.log(`✗ [${r.set}/${r.kind}] ${r.say}\n    ${r.answer}\n    used ${r.used?.join(', ') || 'nothing'}; ${r.wrong.join('; ')}`)
  mkdirSync('test-results', { recursive: true })
  writeFileSync('test-results/assistant.json', JSON.stringify({ at: new Date().toISOString(), summary, rows }, null, 1))
  await stop()
  if (process.env.GATE) expect(rows.filter((r) => !r.wrong.length).length / rows.length).toBeGreaterThanOrEqual(0.9)
})

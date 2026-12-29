import { describe, expect, it } from 'vitest'
import { readProducts } from '../src/csv'
import { centavos, deliveryFee, peso, slugify } from '../src/data'
import { when } from '../src/owner'
import { firstToFinish, mayAnswer, samePhone, unknownAmounts, wantsPerson } from '../src/helper'
import { contrast, FONTS, parseTheme, presetTheme, PRESETS, themeCss, themeVars, type PresetId } from '../src/theme'

describe('themes', () => {
  const pairs = [['--on-bg', '--bg'], ['--ink', '--surface'], ['--on-primary', '--primary'], ['--on-accent', '--accent'], ['--link', '--bg'], ['--muted', '--bg'], ['--muted', '--surface'], ['--on-soft', '--soft']]
  const check = (vars: Record<string, string>, name: string) => pairs.forEach(([text, back]) => expect(contrast(vars[text], vars[back]), `${name}: ${text} on ${back}`).toBeGreaterThanOrEqual(4.5))
  it('every ready-made look can be read', () => { for (const id of Object.keys(PRESETS) as PresetId[]) check(themeVars(presetTheme(id)), id) })
  it('stays readable whatever colours the owner picks', () => {
    let seed = 7
    const colour = () => '#' + (seed = (seed * 1103515245 + 12345) % 2147483648).toString(16).padStart(8, '0').slice(1, 7)
    for (let i = 0; i < 400; i++) {
      const [bg, ink, primary, accent] = [colour(), colour(), colour(), colour()]
      const vars = themeVars(parseTheme({ bg, surface: bg, ink, primary, accent }))
      check(vars, [bg, ink, primary, accent].join(' '))
    }
  })
  it('ignores anything that is not a real choice, so no one can inject styles', () => {
    const theme = parseTheme({ preset: 'ink', bg: 'red;}body{display:none', heading: '__proto__', corners: '9999', columns: 'x', hero: 'constructor' })
    expect(theme).toEqual({ ...presetTheme('ink'), corners: 32 })
    expect(themeCss(theme)).not.toContain('display')
  })
  it('names only fonts that exist', () => { for (const p of Object.values(PRESETS)) { expect(FONTS).toHaveProperty(p.theme.heading); expect(FONTS).toHaveProperty(p.theme.body) } })
  it('offers the Diurne suite\'s eight themes, each a look of its own', () => {
    expect(Object.values(PRESETS).map((p) => p.name)).toEqual(['Photo', 'Minimal', 'Big type', 'Magazine', 'One ink', 'Paper', 'Collage', 'Screen'])
    expect(new Set(Object.values(PRESETS).map((p) => `${p.theme.bg}/${p.theme.heading}`)).size).toBe(8)
    for (const p of Object.values(PRESETS)) expect(p.vibe.length).toBeLessThan(90)
  })
})

describe('money and products', () => {
  it('reads prices the way people type them', () => {
    expect(['₱1,250.50', 'PHP 90', '0', ' 45.5 '].map(centavos)).toEqual([125050, 9000, 0, 4550])
    expect(['free', '-5', '1.234', '', '1e5', null].map(centavos)).toEqual([null, null, null, null, null, null])
    expect(peso(125050)).toBe('₱1,250.50')
  })
  it('keeps good rows and explains bad ones', () => {
    const { products, problems } = readProducts('\uFEFFproduct name;PRICE;Qty\r\n"Mug ""big""; blue";450;3\r\nVase;abc;1\r\nLamp;5;-1\r\n;;\r\n')
    expect(products.map((p) => [p.title, p.price, p.stock])).toEqual([['Mug "big"; blue', 45000, 3]])
    expect(problems).toEqual(['Row 3 (Vase): "abc" is not a price.', 'Row 4 (Lamp): "-1" is not a stock number.'])
    expect(readProducts('a,b\n1,2').problems[0]).toMatch(/headings/)
  })
  it('joins rows with the same name into one product with options', () => {
    const { products, problems } = readProducts('Name,Size,Price,Stock\nShirt,Small,350,2\nshirt,Large,380,1\nShirt,small,350,1\nCap,,200,4\nCap,,200,4')
    expect(products.map((p) => [p.title, p.options])).toEqual([['Shirt', [{ name: 'Small', price: 35000, stock: 2 }, { name: 'Large', price: 38000, stock: 1 }]], ['Cap', []]])
    expect(problems).toEqual(['Row 4 (Shirt): the option "small" is there twice.', 'Row 6 (Cap): this name is there twice. Give each row its own Option.'])
  })
  it('writes amounts the way people read them', () => {
    expect([0, 5, 9500, 125050, 100000000, 123456789, -250000].map(peso)).toEqual(['₱0', '₱0.05', '₱95', '₱1,250.50', '₱1,000,000', '₱1,234,567.89', '-₱2,500'])
    expect([Date.UTC(2026, 11, 22, 12, 5), Date.UTC(2026, 11, 31, 16, 0)].map(when)).toEqual(['Dec 22, 8:05 PM', 'Jan 1, 12:00 AM'])
  })
  it('makes web addresses from names', () => expect(slugify('  Piña & Niño — 2!')).toBe('pina-nino-2'))
  it('charges delivery by area, and nothing above the free amount', () => {
    const d = { areas: [{ name: 'Luzon', on: true, fee: 100 }, { name: 'Visayas', on: false, fee: 200 }], freeOver: 1000, time: '', pickup: false, pickupAddress: '' }
    expect([deliveryFee(d, 'Luzon', 999), deliveryFee(d, 'Luzon', 1000), deliveryFee({ ...d, freeOver: 0 }, 'Luzon', 9999)]).toEqual([100, 0, 100])
  })
})

describe('assistant limits', () => {
  it('stops at the free amount unless the owner set money aside', () => {
    const usage = { units: 0, replies: 0, today: 9600, pesos: 0.5 }
    expect([mayAnswer({ ...usage, today: 9000 }, 0), mayAnswer(usage, 0), mayAnswer(usage, 1), mayAnswer(usage, 0.5)]).toEqual([true, false, true, false])
  })
  it('catches made-up amounts', () => {
    expect(unknownAmounts('It is ₱1,250 plus 100 pesos.', 'Cake, ₱1,250. Delivery ₱90')).toEqual(['₱100'])
    expect(unknownAmounts('It is ₱1,250.00.', 'Cake, ₱1,250')).toEqual([])
  })
  it('knows when someone wants a person', () => {
    expect(['I want to talk to a person', 'connect me to customer support', 'can I speak with the owner?'].every(wantsPerson)).toBe(true)
    expect(['a gift for a person who likes tea', 'who is the owner of this design', 'do you have cake'].some(wantsPerson)).toBe(false)
  })
  it('starts a second try when the first one hangs, and gives up in the end', async () => {
    const hang = () => new Promise<string>(() => {})
    let tries = 0
    expect(await firstToFinish(() => (++tries === 1 ? hang() : Promise.resolve('second')), 10, 500)).toBe('second')
    tries = 0
    expect(await firstToFinish(async () => `try ${++tries}`, 10, 500)).toBe('try 1')
    await expect(firstToFinish(hang, 5, 30)).rejects.toThrow('too slow')
  })
  it('needs a full matching number to show an order', () => expect([samePhone('+63 917 555 0100', '09175550100'), samePhone('0917', '0917')]).toEqual([true, false]))
})

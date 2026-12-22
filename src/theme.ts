/**
 * Everything about how a shop looks. This file runs in two places: the Worker uses it to draw the shop, and the
 * browser uses the same code for the live preview, so what the owner sees while editing is what shoppers get.
 */
export const FONTS = {
  newsreader: { name: 'Newsreader', feel: 'Bookish', stack: 'Georgia, serif', weight: 500, track: '-0.02em' },
  cormorant: { name: 'Cormorant', feel: 'Elegant', stack: 'Georgia, serif', weight: 600, track: '-0.01em' },
  'instrument-sans': { name: 'Instrument Sans', feel: 'Neat', stack: 'system-ui, sans-serif', weight: 600, track: '-0.02em' },
  figtree: { name: 'Figtree', feel: 'Friendly', stack: 'system-ui, sans-serif', weight: 700, track: '-0.02em' },
  manrope: { name: 'Manrope', feel: 'Modern', stack: 'system-ui, sans-serif', weight: 700, track: '-0.03em' },
  jost: { name: 'Jost', feel: 'Geometric', stack: 'system-ui, sans-serif', weight: 500, track: '0' },
  sora: { name: 'Sora', feel: 'Techy', stack: 'system-ui, sans-serif', weight: 600, track: '-0.02em' },
  nunito: { name: 'Nunito', feel: 'Soft', stack: 'system-ui, sans-serif', weight: 800, track: '-0.01em' },
  archivo: { name: 'Archivo', feel: 'Sturdy', stack: 'system-ui, sans-serif', weight: 800, track: '-0.02em' },
  'bricolage-grotesque': { name: 'Bricolage', feel: 'Handmade', stack: 'system-ui, sans-serif', weight: 700, track: '-0.03em' },
  'baloo-2': { name: 'Baloo', feel: 'Bubbly', stack: 'system-ui, sans-serif', weight: 700, track: '-0.01em' },
  fredoka: { name: 'Fredoka', feel: 'Playful', stack: 'system-ui, sans-serif', weight: 600, track: '0' },
  unbounded: { name: 'Unbounded', feel: 'Loud', stack: 'system-ui, sans-serif', weight: 600, track: '-0.03em' },
  anton: { name: 'Anton', feel: 'Poster', stack: 'Impact, sans-serif', weight: 400, track: '0' },
} as const
export type FontId = keyof typeof FONTS

/** Choices with a fixed list of answers. The label is what the owner reads. */
export const OPTIONS = {
  header: { left: 'Name on the left', center: 'Name in the middle' },
  tone: { plain: 'Same as the page', brand: 'Main colour' },
  hero: { split: 'Words beside a picture', banner: 'Big colour banner', poster: 'Giant words', simple: 'Straight to products' },
  card: { plain: 'No frame', outline: 'Outline', raised: 'Shadow', tint: 'Tinted' },
  button: { match: 'Same as corners', pill: 'Fully round', square: 'Square' },
  photo: { square: 'Square', portrait: 'Tall', landscape: 'Wide' },
  spacing: { cozy: 'Close together', normal: 'Normal', airy: 'Lots of space' },
  caps: { normal: 'Normal', upper: 'ALL CAPITALS' },
} as const
export type Options = { [K in keyof typeof OPTIONS]: keyof (typeof OPTIONS)[K] }

export const COLOURS = { bg: 'Page', surface: 'Cards', ink: 'Words', primary: 'Main colour', accent: 'Highlight' } as const
export type Colours = Record<keyof typeof COLOURS, string>
export type Theme = Colours & Options & { preset: PresetId; heading: FontId; body: FontId; corners: number; columns: number }

const preset = (name: string, vibe: string, theme: Omit<Theme, 'preset'>) => ({ name, vibe, theme })
export const PRESETS = {
  quiet: preset('Quiet Home', 'Calm and grown-up. Homeware, linen, ceramics.', {
    bg: '#eceff1', surface: '#f8f9fa', ink: '#23272e', primary: '#6e2136', accent: '#8fa3ad', heading: 'newsreader', body: 'instrument-sans',
    corners: 3, columns: 3, header: 'left', tone: 'plain', hero: 'split', card: 'plain', button: 'match', photo: 'portrait', spacing: 'airy', caps: 'normal' }),
  bakery: preset('Bakery', 'Warm and generous. Bread, cakes, home cooking.', {
    bg: '#ffe9a8', surface: '#fff8e1', ink: '#46160f', primary: '#b4231c', accent: '#f08a24', heading: 'baloo-2', body: 'nunito',
    corners: 18, columns: 3, header: 'center', tone: 'plain', hero: 'banner', card: 'tint', button: 'pill', photo: 'square', spacing: 'normal', caps: 'normal' }),
  street: preset('Street', 'Loud and sharp. Shirts, caps, sneakers.', {
    bg: '#ffffff', surface: '#ffffff', ink: '#000000', primary: '#1f35ff', accent: '#e6ff3d', heading: 'anton', body: 'archivo',
    corners: 0, columns: 4, header: 'left', tone: 'plain', hero: 'poster', card: 'outline', button: 'square', photo: 'portrait', spacing: 'cozy', caps: 'upper' }),
  clean: preset('Clean Care', 'Fresh and trustworthy. Skincare, soap, wellness.', {
    bg: '#eef7f8', surface: '#ffffff', ink: '#12343b', primary: '#0b6b78', accent: '#ff9e8a', heading: 'manrope', body: 'manrope',
    corners: 14, columns: 4, header: 'left', tone: 'plain', hero: 'split', card: 'raised', button: 'pill', photo: 'square', spacing: 'normal', caps: 'normal' }),
  garden: preset('Garden', 'Earthy and handmade. Plants, crafts, baskets.', {
    bg: '#e3ecd2', surface: '#f3f7e9', ink: '#19301f', primary: '#1f5a35', accent: '#e88fb4', heading: 'bricolage-grotesque', body: 'figtree',
    corners: 10, columns: 3, header: 'left', tone: 'brand', hero: 'split', card: 'tint', button: 'match', photo: 'portrait', spacing: 'normal', caps: 'normal' }),
  playroom: preset('Playroom', 'Bright and bouncy. Toys, kids, party things.', {
    bg: '#dff1ff', surface: '#ffffff', ink: '#1d2b64', primary: '#d92f6a', accent: '#ffd23f', heading: 'fredoka', body: 'nunito',
    corners: 28, columns: 3, header: 'center', tone: 'plain', hero: 'banner', card: 'raised', button: 'pill', photo: 'square', spacing: 'normal', caps: 'normal' }),
  night: preset('Night Market', 'Dark with neon. Gadgets, collectibles, late hours.', {
    bg: '#141a38', surface: '#1f2750', ink: '#f1efff', primary: '#ffb52e', accent: '#ff5c93', heading: 'unbounded', body: 'sora',
    corners: 12, columns: 4, header: 'left', tone: 'plain', hero: 'poster', card: 'tint', button: 'match', photo: 'square', spacing: 'cozy', caps: 'normal' }),
  heirloom: preset('Heirloom', 'Formal and fine. Jewellery, gifts, keepsakes.', {
    bg: '#f6f2f9', surface: '#ffffff', ink: '#2d1a3e', primary: '#4a2468', accent: '#b98a34', heading: 'cormorant', body: 'jost',
    corners: 0, columns: 3, header: 'center', tone: 'plain', hero: 'simple', card: 'plain', button: 'square', photo: 'portrait', spacing: 'airy', caps: 'normal' }),
}
export type PresetId = keyof typeof PRESETS
export const presetTheme = (id: PresetId): Theme => ({ preset: id, ...PRESETS[id].theme })

/** What the shop sells decides which theme is suggested first and which sample products are offered. */
export const KINDS: Record<string, { name: string; preset: PresetId }> = {
  home: { name: 'Home and decor', preset: 'quiet' },
  food: { name: 'Food and baking', preset: 'bakery' },
  fashion: { name: 'Clothes and accessories', preset: 'street' },
  beauty: { name: 'Beauty and wellness', preset: 'clean' },
  plants: { name: 'Plants and crafts', preset: 'garden' },
  kids: { name: 'Toys and kids', preset: 'playroom' },
  gadgets: { name: 'Gadgets and collectibles', preset: 'night' },
  gifts: { name: 'Jewellery and gifts', preset: 'heirloom' },
}

const has = <T extends object>(list: T, key: unknown): key is keyof T => typeof key === 'string' && Object.hasOwn(list, key)
const within = (value: unknown, min: number, max: number, fallback: number) => {
  const n = value === '' || value == null ? NaN : Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback
}

/** Accepts anything (a form, saved data, a tampered request) and always returns a complete, safe theme. */
export function parseTheme(input: Record<string, unknown>): Theme {
  const theme = presetTheme(has(PRESETS, input.preset) ? input.preset : 'quiet')
  for (const key of Object.keys(COLOURS) as (keyof Colours)[])
    if (typeof input[key] === 'string' && /^#[0-9a-f]{6}$/i.test(input[key])) theme[key] = input[key].toLowerCase()
  for (const key of Object.keys(OPTIONS) as (keyof Options)[])
    if (has(OPTIONS[key], input[key])) Object.assign(theme, { [key]: input[key] })
  if (has(FONTS, input.heading)) theme.heading = input.heading
  if (has(FONTS, input.body)) theme.body = input.body
  theme.corners = within(input.corners, 0, 32, theme.corners)
  theme.columns = within(input.columns, 2, 5, theme.columns)
  return theme
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: string, b: string, share: number) => {
  const [x, y] = [channels(a), channels(b)]
  return '#' + x.map((v, i) => Math.round(v * share + y[i] * (1 - share)).toString(16).padStart(2, '0')).join('')
}
const light = (hex: string) => {
  const [r, g, b] = channels(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** 1 = invisible, 21 = black on white. Ordinary text needs at least 4.5 to be readable. */
export const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
const best = (on: string) => (contrast('#ffffff', on) >= contrast('#000000', on) ? '#ffffff' : '#000000')
/** Nudges a colour towards black or white only as far as needed to be readable on every given background. */
export function readable(colour: string, backgrounds: string[], minimum = 4.5): string {
  const ok = (c: string) => backgrounds.every((b) => contrast(c, b) >= minimum)
  if (ok(colour)) return colour
  for (let share = 0.9; share >= 0; share -= 0.1)
    for (const end of [best(backgrounds[0]), best(backgrounds[0]) === '#ffffff' ? '#000000' : '#ffffff'])
      if (ok(mix(colour, end, Math.max(0, share)))) return mix(colour, end, Math.max(0, share))
  return best(backgrounds[0])
}

const RATIO = { square: '1 / 1', portrait: '4 / 5', landscape: '4 / 3' }
const GAP = { cozy: '0.75rem', normal: '1.5rem', airy: '2.5rem' }
const SECTION = { cozy: '2.5rem', normal: '4rem', airy: '6rem' }

export function themeVars(theme: Theme): Record<string, string> {
  const { bg, surface, primary, accent } = theme
  const ink = readable(theme.ink, [bg, surface])
  const [heading, body] = [FONTS[theme.heading], FONTS[theme.body]]
  const softBg = mix(primary, bg, 0.12)
  return {
    '--bg': bg, '--surface': surface, '--ink': ink, '--primary': primary, '--accent': accent,
    '--on-bg': readable(theme.ink, [bg]), '--on-primary': contrast(bg, primary) >= 4.5 ? bg : best(primary), '--on-accent': contrast(ink, accent) >= 4.5 ? ink : best(accent),
    '--muted': readable(mix(ink, bg, 0.7), [bg, surface]), '--line': mix(ink, bg, 0.18), '--edge': readable(mix(ink, bg, 0.5), [bg, surface], 3),
    '--link': readable(primary, [bg, surface]), '--soft': softBg, '--on-soft': readable(ink, [softBg]),
    '--radius': `${theme.corners}px`, '--button-radius': theme.button === 'pill' ? '999px' : theme.button === 'square' ? '0px' : `${Math.min(theme.corners, 22)}px`,
    '--heading': `"${theme.heading}", ${heading.stack}`, '--heading-weight': String(heading.weight), '--heading-track': heading.track,
    '--body': `"${theme.body}", ${body.stack}`, '--columns': String(theme.columns), '--photo': RATIO[theme.photo],
    '--gap': GAP[theme.spacing], '--section': SECTION[theme.spacing], '--caps': theme.caps === 'upper' ? 'uppercase' : 'none',
  }
}
const css = (theme: Theme) => `:root{color-scheme:${light(theme.bg) < 0.18 ? 'dark' : 'light'};${Object.entries(themeVars(theme)).map(([k, v]) => `${k}:${v}`).join(';')}}`
let last = { key: '', css: '' }
/** Every page needs this and it rarely changes, so the last one is kept. */
export function themeCss(theme: Theme) {
  const key = JSON.stringify(theme)
  if (last.key !== key) last = { key, css: css(theme) }
  return last.css
}
/** Layout choices become attributes on <html>, so the preview can switch them without reloading. */
export const themeAttributes = (theme: Theme) => ({ 'data-header': theme.header, 'data-tone': theme.tone, 'data-hero': theme.hero, 'data-card': theme.card })

/** Colours the owner picked that had to be adjusted to stay readable. Shown as a note, never as an error. */
export function readabilityNotes(theme: Theme): string[] {
  const vars = themeVars(theme)
  const notes: string[] = []
  if (vars['--ink'] !== theme.ink) notes.push('Your word colour was hard to read on this page colour, so shoppers will see a stronger version of it.')
  if (vars['--link'] !== theme.primary) notes.push('Links use a stronger version of your main colour so they can be read. Buttons keep your exact colour.')
  return notes
}

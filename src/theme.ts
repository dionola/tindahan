/**
 * Everything about how a shop looks. This file runs in two places: the Worker uses it to draw the shop, and the
 * browser uses the same code for the live preview, so what the owner sees while editing is what shoppers get.
 */
export const FONTS = {
  archivo: { name: 'Archivo', feel: 'Sans', stack: 'system-ui, sans-serif', weight: 640, track: '-0.02em' },
  'instrument-serif': { name: 'Instrument Serif', feel: 'Editorial', stack: 'Georgia, serif', weight: 400, track: '-0.02em' },
  'ibm-plex-mono': { name: 'IBM Plex Mono', feel: 'Typewriter', stack: 'ui-monospace, Menlo, monospace', weight: 500, track: '0' },
  'abril-fatface': { name: 'Abril Fatface', feel: 'Ticket', stack: 'Georgia, serif', weight: 400, track: '0' },
  'bagel-fat-one': { name: 'Bagel Fat One', feel: 'Sticker', stack: '"Arial Rounded MT Bold", sans-serif', weight: 400, track: '0.01em' },
  'reenie-beanie': { name: 'Reenie Beanie', feel: 'Handwritten', stack: '"Comic Sans MS", cursive', weight: 400, track: '0' },
  vt323: { name: 'VT323', feel: 'Terminal', stack: 'ui-monospace, Menlo, monospace', weight: 400, track: '0' },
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
/**
 * The eight themes follow the Diurne suite: Photo, Minimal, Big type, Magazine, One ink, Paper, Collage and Screen.
 * Each sets the theme data below; its motif (ticket notches, scanlines, stickers, halftone dots) lives in shop.css.
 */
export const PRESETS = {
  photo: preset('Photo', 'The picture is the page. Edge-to-edge photos on a dark ground.', {
    bg: '#0c0d0e', surface: '#141518', ink: '#ffffff', primary: '#f3eee3', accent: '#f0b070', heading: 'archivo', body: 'archivo',
    corners: 0, columns: 3, header: 'left', tone: 'plain', hero: 'poster', card: 'plain', button: 'pill', photo: 'portrait', spacing: 'normal', caps: 'normal' }),
  space: preset('Minimal', 'Warm paper, light type, hairlines and a lot of air.', {
    bg: '#f5f4f0', surface: '#f5f4f0', ink: '#141414', primary: '#141414', accent: '#cfcbc1', heading: 'archivo', body: 'archivo',
    corners: 0, columns: 3, header: 'left', tone: 'plain', hero: 'split', card: 'plain', button: 'pill', photo: 'portrait', spacing: 'airy', caps: 'normal' }),
  type: preset('Big type', 'Two colours and enormous heavy letters, turned over at each section.', {
    bg: '#1b3fd0', surface: '#1b3fd0', ink: '#f4efe4', primary: '#f4efe4', accent: '#f4efe4', heading: 'archivo', body: 'archivo',
    corners: 0, columns: 3, header: 'left', tone: 'plain', hero: 'poster', card: 'plain', button: 'square', photo: 'square', spacing: 'cozy', caps: 'normal' }),
  magazine: preset('Magazine', 'Warm paper, serif headlines, hairlines and italic notes.', {
    bg: '#f4f0e7', surface: '#f8f4ec', ink: '#17130f', primary: '#17130f', accent: '#c8402c', heading: 'instrument-serif', body: 'archivo',
    corners: 0, columns: 3, header: 'left', tone: 'plain', hero: 'split', card: 'plain', button: 'square', photo: 'portrait', spacing: 'normal', caps: 'normal' }),
  ink: preset('One ink', 'A single colour printed in dots on cream paper.', {
    bg: '#f1ede2', surface: '#f1ede2', ink: '#1b3fd0', primary: '#1b3fd0', accent: '#c62f12', heading: 'archivo', body: 'archivo',
    corners: 2, columns: 3, header: 'left', tone: 'plain', hero: 'poster', card: 'outline', button: 'match', photo: 'portrait', spacing: 'normal', caps: 'normal' }),
  paper: preset('Paper', 'Tickets on brown card, set in fat serif and typewriter.', {
    bg: '#c9b48e', surface: '#fbf6ea', ink: '#2a1d10', primary: '#2a1d10', accent: '#a8472e', heading: 'abril-fatface', body: 'ibm-plex-mono',
    corners: 10, columns: 3, header: 'left', tone: 'plain', hero: 'banner', card: 'tint', button: 'match', photo: 'square', spacing: 'normal', caps: 'normal' }),
  collage: preset('Collage', 'Cut out and stuck down, a little crooked.', {
    bg: '#f5b3dc', surface: '#ffffff', ink: '#15131a', primary: '#ff4a2e', accent: '#3a4bff', heading: 'bagel-fat-one', body: 'archivo',
    corners: 8, columns: 3, header: 'left', tone: 'plain', hero: 'poster', card: 'plain', button: 'match', photo: 'square', spacing: 'normal', caps: 'normal' }),
  screen: preset('Screen', 'A green terminal in the dark, with scanlines.', {
    bg: '#060906', surface: '#0a140d', ink: '#8dffa6', primary: '#8dffa6', accent: '#ffd34d', heading: 'vt323', body: 'ibm-plex-mono',
    corners: 2, columns: 3, header: 'left', tone: 'plain', hero: 'poster', card: 'outline', button: 'match', photo: 'square', spacing: 'normal', caps: 'normal' }),
}
export type PresetId = keyof typeof PRESETS
export const presetTheme = (id: PresetId): Theme => ({ preset: id, ...PRESETS[id].theme })

/** What the shop sells decides which theme is suggested first and which sample products are offered. */
export const KINDS: Record<string, { name: string; preset: PresetId }> = {
  home: { name: 'Home and decor', preset: 'space' },
  food: { name: 'Food and baking', preset: 'magazine' },
  fashion: { name: 'Clothes and accessories', preset: 'type' },
  beauty: { name: 'Beauty and wellness', preset: 'photo' },
  plants: { name: 'Plants and crafts', preset: 'ink' },
  kids: { name: 'Toys and kids', preset: 'collage' },
  gadgets: { name: 'Gadgets and collectibles', preset: 'screen' },
  gifts: { name: 'Jewellery and gifts', preset: 'paper' },
}

const has = <T extends object>(list: T, key: unknown): key is keyof T => typeof key === 'string' && Object.hasOwn(list, key)
const within = (value: unknown, min: number, max: number, fallback: number) => {
  const n = value === '' || value == null ? NaN : Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback
}

/** Accepts anything (a form, saved data, a tampered request) and always returns a complete, safe theme. */
export function parseTheme(input: Record<string, unknown>): Theme {
  const theme = presetTheme(has(PRESETS, input.preset) ? input.preset : 'space')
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
export const themeAttributes = (theme: Theme) => ({ 'data-preset': theme.preset, 'data-header': theme.header, 'data-tone': theme.tone, 'data-hero': theme.hero, 'data-card': theme.card })

/** Colours the owner picked that had to be adjusted to stay readable. Shown as a note, never as an error. */
export function readabilityNotes(theme: Theme): string[] {
  const vars = themeVars(theme)
  const notes: string[] = []
  if (vars['--ink'] !== theme.ink) notes.push('Your word colour was hard to read on this page colour, so shoppers will see a stronger version of it.')
  if (vars['--link'] !== theme.primary) notes.push('Links use a stronger version of your main colour so they can be read. Buttons keep your exact colour.')
  return notes
}

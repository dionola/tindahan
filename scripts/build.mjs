// Bundles the browser scripts and copies only the font files the themes use.
import { build } from 'esbuild'
import { existsSync } from 'node:fs'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'

// The Worker itself. Splitting keeps the passkey and email libraries out of the file every page has to load.
await rm('dist', { recursive: true, force: true })
await build({ entryPoints: ['src/index.tsx'], outdir: 'dist', bundle: true, splitting: true, minify: true, sourcemap: false, format: 'esm', target: 'es2024', platform: 'neutral', mainFields: ['module', 'main'], conditions: ['workerd', 'worker', 'browser'], jsx: 'automatic', jsxImportSource: 'hono/jsx', external: ['node:*', 'cloudflare:*'] })

const out = 'public/build'
await rm(out, { recursive: true, force: true })
await mkdir(`${out}/fonts`, { recursive: true })
await build({ entryPoints: ['client/owner.ts', 'client/shop.ts'], outdir: out, bundle: true, minify: true, format: 'esm', target: 'es2022' })

// The Diurne suite's lettering: Archivo (Sans), Instrument Serif, IBM Plex Mono, Abril Fatface, Bagel Fat One, Reenie Beanie and VT323.
// A face is copied once for each subset it has. The latin-ext subset holds the peso sign.
const ranges = {
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
}
let css = ''
const face = async (id, pkg, files, weight, style = 'normal') => {
  for (const [subset, range] of Object.entries(ranges)) {
    const file = files(subset)
    if (!existsSync(`node_modules/${pkg}/files/${file}`)) continue
    await cp(`node_modules/${pkg}/files/${file}`, `${out}/fonts/${file}`)
    css += `@font-face{font-family:"${id}";font-weight:${weight};font-style:${style};font-display:swap;src:url(/build/fonts/${file}) format("woff2");unicode-range:${range}}\n`
  }
}
await face('archivo', '@fontsource-variable/archivo', (s) => `archivo-${s}-wght-normal.woff2`, '100 900')
await face('instrument-serif', '@fontsource/instrument-serif', (s) => `instrument-serif-${s}-400-normal.woff2`, '400')
await face('instrument-serif', '@fontsource/instrument-serif', (s) => `instrument-serif-${s}-400-italic.woff2`, '400', 'italic')
for (const weight of ['400', '500']) await face('ibm-plex-mono', '@fontsource/ibm-plex-mono', (s) => `ibm-plex-mono-${s}-${weight}-normal.woff2`, weight)
await face('abril-fatface', '@fontsource/abril-fatface', (s) => `abril-fatface-${s}-400-normal.woff2`, '400')
await face('bagel-fat-one', '@fontsource/bagel-fat-one', (s) => `bagel-fat-one-${s}-400-normal.woff2`, '400')
await face('reenie-beanie', '@fontsource/reenie-beanie', (s) => `reenie-beanie-${s}-400-normal.woff2`, '400')
await face('vt323', '@fontsource/vt323', (s) => `vt323-${s}-400-normal.woff2`, '400')
await writeFile(`${out}/fonts.css`, css)

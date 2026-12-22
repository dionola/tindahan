// Bundles the browser scripts and copies only the font files the themes use.
import { build } from 'esbuild'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'

// The Worker itself. Splitting keeps the passkey and email libraries out of the file every page has to load.
await rm('dist', { recursive: true, force: true })
await build({ entryPoints: ['src/index.tsx'], outdir: 'dist', bundle: true, splitting: true, minify: true, sourcemap: false, format: 'esm', target: 'es2024', platform: 'neutral', mainFields: ['module', 'main'], conditions: ['workerd', 'worker', 'browser'], jsx: 'automatic', jsxImportSource: 'hono/jsx', external: ['node:*', 'cloudflare:*'] })

const out = 'public/build'
await rm(out, { recursive: true, force: true })
await mkdir(`${out}/fonts`, { recursive: true })
await build({ entryPoints: ['client/owner.ts', 'client/shop.ts'], outdir: out, bundle: true, minify: true, format: 'esm', target: 'es2022' })

const variable = ['newsreader', 'instrument-sans', 'baloo-2', 'nunito', 'archivo', 'manrope', 'bricolage-grotesque', 'figtree', 'fredoka', 'unbounded', 'sora', 'cormorant', 'jost']
// latin-ext holds the peso sign.
const ranges = { 'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF', latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' }
let css = ''
const face = async (name, dir, file, weight) => {
  for (const [subset, range] of Object.entries(ranges)) {
    const f = file(subset)
    await cp(`node_modules/${dir}/files/${f}`, `${out}/fonts/${f}`)
    css += `@font-face{font-family:"${name}";font-weight:${weight};font-display:swap;src:url(/build/fonts/${f}) format("woff2");unicode-range:${range}}\n`
  }
}
for (const id of variable) await face(id, `@fontsource-variable/${id}`, (s) => `${id}-${s}-wght-normal.woff2`, '100 900')
await face('anton', '@fontsource/anton', (s) => `anton-${s}-400-normal.woff2`, 400)
await writeFile(`${out}/fonts.css`, css)

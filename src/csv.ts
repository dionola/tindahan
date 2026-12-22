import { centavos, slugify, type NewProduct } from './data'

function table(text: string): string[][] {
  const first = text.split(/\r?\n/, 1)[0]
  const comma = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0]
  const rows: string[][] = [[]]
  let cell = ''
  let inside = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inside) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') { cell += '"'; i++ } else inside = false
    } else if (c === '"' && cell === '') inside = true
    else if (c === comma || c === '\n') {
      rows[rows.length - 1].push(cell.replace(/\r$/, '').trim())
      cell = ''
      if (c === '\n') rows.push([])
    } else cell += c
  }
  rows[rows.length - 1].push(cell.replace(/\r$/, '').trim())
  return rows
}

const COLUMNS: Record<string, string[]> = {
  title: ['name', 'product', 'title', 'product name', 'item'], price: ['price', 'price (php)', 'amount'], stock: ['stock', 'quantity', 'qty'],
  option: ['option', 'variant', 'size', 'colour', 'color'], category: ['category', 'type'], description: ['description', 'details'],
}
export const MAX_ROWS = 500
export const TEMPLATE = 'Name,Option,Price,Stock,Category,Description\n"Stoneware mug",,450,12,Kitchen,"Holds 350 ml. Safe in the dishwasher."\n"Plain shirt",Small,350,8,Shirts,"Soft cotton."\n"Plain shirt",Large,380,5,Shirts,\n'

/** Keeps every good row and explains every bad one by its row number in the spreadsheet. */
export function readProducts(text: string): { products: NewProduct[]; problems: string[] } {
  const rows = table(text.replace(/^\uFEFF/, ''))
  const heads = rows[0].map((h) => h.toLowerCase())
  const at = Object.fromEntries(Object.entries(COLUMNS).map(([key, names]) => [key, heads.findIndex((h) => names.includes(h))]))
  if (at.title < 0 || at.price < 0) return { products: [], problems: ['The first row needs the headings Name and Price. Download the template to see how it should look.'] }
  const products: NewProduct[] = []
  const byName = new Map<string, NewProduct>()
  const problems: string[] = []
  rows.slice(1).forEach((row, i) => {
    if (row.every((c) => !c)) return
    if (products.length >= MAX_ROWS) { if (products.length === MAX_ROWS && !problems.some((p) => p.startsWith('Only'))) problems.push(`Only the first ${MAX_ROWS} products were added. Upload the rest in a second file.`); return }
    const get = (key: string) => (at[key] >= 0 ? (row[at[key]] ?? '') : '')
    const price = centavos(get('price'))
    const stock = get('stock') === '' ? 0 : Number(get('stock'))
    if (!get('title')) problems.push(`Row ${i + 2}: the name is empty.`)
    else if (price === null) problems.push(`Row ${i + 2} (${get('title').slice(0, 40)}): "${get('price').slice(0, 20)}" is not a price.`)
    else if (!Number.isInteger(stock) || stock < 0 || stock > 1e6) problems.push(`Row ${i + 2} (${get('title').slice(0, 40)}): "${get('stock').slice(0, 20)}" is not a stock number.`)
    else {
      const option = get('option').slice(0, 60)
      const same = byName.get(slugify(get('title')))
      // Rows with the same name and different options are one product.
      if (same && option && same.options?.length) {
        if (same.options.some((o) => o.name.toLowerCase() === option.toLowerCase())) problems.push(`Row ${i + 2} (${get('title').slice(0, 40)}): the option "${option}" is there twice.`)
        else same.options.push({ name: option, price, stock })
        return
      }
      if (same) { problems.push(`Row ${i + 2} (${get('title').slice(0, 40)}): this name is there twice. Give each row its own Option.`); return }
      const product: NewProduct = { title: get('title').slice(0, 120), price, stock, category: get('category').slice(0, 40), description: get('description').slice(0, 2000), image: '', visible: 1, options: option ? [{ name: option, price, stock }] : [] }
      byName.set(slugify(product.title), product)
      products.push(product)
    }
  })
  return { products, problems }
}

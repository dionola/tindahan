import { centavos, type NewProduct } from './data'

/** Sample product photos live in public/samples (credited in public/samples/CREDITS.md). An empty string falls back to the product's initial. */
export const sampleUrl = (name: string) => `/samples/${name}.webp`

const item = (title: string, price: string, stock: number, category: string, photo: string, description: string): NewProduct =>
  ({ title, price: centavos(price)!, stock, category, description, image: `sample:${photo}`, visible: 1 })
/** Splits the stock over the given options. A number after the name is added to the price, in pesos. */
const comes = (p: NewProduct, ...options: [string, number?][]): NewProduct =>
  ({ ...p, options: options.map(([name, extra = 0]) => ({ name, price: p.price + extra * 100, stock: Math.max(1, Math.floor(p.stock / options.length)) })) })

const SAMPLES: Record<string, NewProduct[]> = {
  home: [
    item('Reactive-glaze stoneware mug', '568', 24, 'Kitchen', 'mug', 'Reactive glaze gives each piece a colour of its own.'),
    item('Small stoneware vase', '454', 10, 'Decor', 'vase', 'Glazed stoneware with a soft, wavy shape.'),
    item('Scented candle in ceramic holder', '397', 40, 'Candles', 'candle', 'An organic ceramic holder that becomes a trinket jar afterwards.'),
    item('Metal table lamp', '3418', 6, 'Lighting', 'lamp', 'Lacquered metal with an angled shade for warm, diffused light.'),
    item('Jute storage basket', '1993', 15, 'Storage', 'basket', 'Handmade jute basket with two handles at the top.'),
    comes(item('Velvet cushion cover', '568', 18, 'Decor', 'cushion', 'A graphic burnout pattern and a concealed zip.'), ['Charcoal'], ['Sage'], ['Rust', 120]),
  ],
  food: [
    item('Country loaf', '220', 12, 'Bread', 'loaf', 'Baked the morning you get it. Keeps for three days in its paper bag.'),
    item('Celebration cake', '1350', 4, 'Cakes', 'cake', 'Serves ten. Tell us the name to write on top in the order notes.'),
    comes(item('Choco chip cookies', '260', 30, 'Cookies', 'cookie', 'Crisp edge, soft middle.'), ['Box of 6'], ['Box of 12', 220]),
    item('Mango jam', '195', 25, 'Pantry', 'jar', 'Fruit, sugar and lemon. Nothing else. 250 g jar.'),
    item('Coffee and mug set', '680', 8, 'Gifts', 'mug', 'A reactive-glaze stoneware mug with 100 g of ground coffee, wrapped.'),
    item('Snack gift box', '990', 10, 'Gifts', 'gift-box', 'Cookies, jam and a small loaf in one lidded jute box.'),
  ],
  fashion: [
    comes(item('Box logo shirt', '650', 30, 'Shirts', 'shirt', 'Heavy cotton with a boxy fit. Choose one size down for a closer fit.'), ['Small'], ['Medium'], ['Large'], ['Extra large', 50]),
    item('Six panel cap', '520', 20, 'Caps', 'cap', 'Adjustable strap. One size.'),
    item('Everyday tote', '380', 35, 'Bags', 'tote', 'Thick canvas that fits a laptop and lunch.'),
    comes(item('Long sleeve shirt', '780', 16, 'Shirts', 'shirt-long', 'Crisp cotton with a buttoned front and a relaxed fit.'), ['Small'], ['Medium'], ['Large']),
    comes(item('Washed cap', '560', 14, 'Caps', 'cap-alt', 'Soft crown, already worn in for you.'), ['Blue'], ['Black']),
    item('Weekend tote', '890', 9, 'Bags', 'tote-weekend', 'The bigger one, with a zip pocket inside.'),
  ],
  beauty: [
    item('Stoneware soap dispenser', '853', 28, 'Bath', 'soap-dispenser', 'Glazed stoneware with a plastic pump. 6 in tall.'),
    item('Striped hand towel', '397', 60, 'Towels', 'hand-towel', 'Soft, absorbent cotton terry with a solid-colour woven hem.'),
    item('Bath towel', '853', 30, 'Towels', 'bath-towel', 'Soft cotton terry that dries quickly, with a hanging loop.'),
    item('Cotton terry bath sheet', '1423', 12, 'Towels', 'bath-sheet', 'Fast-drying cotton terry with a hanger loop on one side.'),
    item('Metal cotton pad holder', '397', 16, 'Vanity', 'pad-holder', 'A slim metal holder for cotton pads. 7 1/2 in tall.'),
    item('Fragrance diffuser', '1138', 7, 'Home', 'diffuser', 'Glass bottle with diffuser sticks and a cork ring.'),
  ],
  plants: [
    item('Stoneware plant pot', '1024', 8, 'Pots', 'plant-pot', 'Glazed stoneware with a fluted texture. 5 in tall.'),
    item('Stoneware plant pot, styled', '1024', 6, 'Pots', 'plant-pot-stand', 'Glazed stoneware with a fluted texture, ready for a windowsill.'),
    item('Reactive-glaze stoneware vase', '2278', 4, 'Vases', 'vase-reaction', 'Bulbous stoneware vase with half-moon discs around the neck.'),
    item('Jute storage basket', '1993', 12, 'Baskets', 'basket-big', 'Handmade jute basket with two handles. 4 3/4 in tall.'),
    item('Mango wood tray', '1708', 10, 'Trays', 'tray-wood', 'Mango wood tray with handles at the short sides.'),
    item('Scented candle in ceramic holder', '397', 26, 'Candles', 'candle-ceramic', 'A small scented candle in an organic ceramic holder.'),
  ],
  kids: [
    item('Soft toy', '340', 15, 'Toys', 'soft-toy', 'Soft toy with appliqués and embroidered details.'),
    item('Toy storage basket with lid', '1024', 9, 'Storage', 'toy-basket', 'Woven cotton fabric basket for tidy toy storage.'),
    item("Children's storage bench", '5128', 5, 'Furniture', 'storage-bench', 'Painted pine bench with room to store treasures inside.'),
    comes(item('Cotton muslin comfort blanket', '568', 22, 'Blankets', 'comfort-blanket', 'Soft, breathable cotton muslin for naps and outings.'), ['Cream'], ['Dots', 80]),
    item("Children's cloud cushion", '1138', 11, 'Cushions', 'cloud-cushion', 'A fluffy cloud-shaped cushion for a child’s room.'),
    item('3-pack muslin comfort blankets', '568', 18, 'Blankets', 'blanket-pack', 'Three breathable cotton muslin comfort blankets.'),
  ],
  gadgets: [
    comes(item('Studio headphones', '2450', 7, 'Audio', 'headphones', 'Closed back, with a cable that comes off.'), ['Black'], ['White']),
    item('Desk robot', '1350', 9, 'Collectibles', 'robot', 'Twelve centimetres tall, with arms that move.'),
    item('Pleated paper table lamp', '2848', 12, 'Desk', 'lamp-desk', 'A pleated paper shade for an individual look. Fabric-covered cord.'),
    item('Mystery box', '990', 20, 'Collectibles', 'gift-box', 'One surprise from a small set, wrapped in a lidded jute box.'),
    item('Dev mug', '568', 32, 'Desk', 'mug', 'Reactive-glaze stoneware. Holds 350 ml, dishwasher safe.'),
    item('Pixel cap', '580', 13, 'Wear', 'cap', 'Stitched badge on the front, adjustable strap.'),
  ],
  gifts: [
    item('Metal jewelry stand', '853', 4, 'Keepsakes', 'jewelry-stand', 'Powder-coated metal with a small tray at the base.'),
    item('Small jute box', '397', 8, 'Boxes', 'jute-box', 'A lidded jute box to keep small things tidy.'),
    item('Stoneware mini vase', '340', 9, 'Keepsakes', 'vase-mini', 'Soft, organic shape with a textured finish.'),
    item('Small scented candle', '568', 21, 'Gifts', 'candle-glass', 'A scented candle in a glass holder, supplied in a gift box.'),
    item('Cotton velvet cushion cover', '568', 7, 'Keepsakes', 'cushion-velvet', 'Cotton velvet with a concealed zip.'),
    item('Round marble tray', '1993', 5, 'Keepsakes', 'tray-marble', 'Round marble tray with a low rim and silicone feet.'),
  ],
}
export const samplesFor = (kind: string) => SAMPLES[kind] ?? SAMPLES.home

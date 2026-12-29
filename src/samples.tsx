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
    item('Stoneware mug', '450', 24, 'Kitchen', 'mug', 'A heavy mug for slow mornings. Holds 350 ml and is safe in the dishwasher.'),
    item('Bud vase', '620', 10, 'Decor', 'vase', 'Small enough for a windowsill, narrow enough for a single stem.'),
    item('Pillar candle', '280', 40, 'Decor', 'candle', 'Unscented wax that burns for about 30 hours.'),
    item('Bedside lamp', '1850', 6, 'Lighting', 'lamp', 'A soft light for reading. Uses a standard E27 bulb.'),
    item('Storage basket', '790', 15, 'Storage', 'basket', 'Woven by hand, with a handle that folds flat.'),
    comes(item('Cushion cover', '540', 18, 'Decor', 'cushion', 'Fits a 45 cm cushion. Zip on one side, machine washable.'), ['Plain'], ['Striped'], ['Quilted', 120]),
  ],
  food: [
    item('Country loaf', '220', 12, 'Bread', 'loaf', 'Baked the morning you get it. Keeps for three days in its paper bag.'),
    item('Celebration cake', '1350', 4, 'Cakes', 'cake', 'Serves ten. Tell us the name to write on top in the order notes.'),
    comes(item('Choco chip cookies', '260', 30, 'Cookies', 'cookie', 'Crisp edge, soft middle.'), ['Box of 6'], ['Box of 12', 220]),
    item('Mango jam', '195', 25, 'Pantry', 'jar', 'Fruit, sugar and lemon. Nothing else. 250 g jar.'),
    item('Coffee and mug set', '680', 8, 'Gifts', 'mug', 'A mug with 100 g of ground coffee, wrapped.'),
    item('Snack gift box', '990', 10, 'Gifts', 'box', 'Cookies, jam and a small loaf in one box.'),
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
    comes(item('Gentle face wash', '390', 28, 'Face', 'bottle', 'For daily use. No added scent.'), ['150 ml'], ['300 ml', 260]),
    item('Oat soap bar', '145', 60, 'Body', 'soap', 'A mild bar with ground oats. 100 g.'),
    item('Overnight cream', '620', 18, 'Face', 'cream', 'A rich cream for the end of the day. 50 g.'),
    item('Hair oil', '450', 22, 'Hair', 'oil', 'Two drops on damp ends. 60 ml.'),
    item('Bath candle', '330', 16, 'Home', 'candle', 'Lightly scented. Burns for about 20 hours.'),
    item('Care gift set', '1180', 7, 'Gifts', 'box', 'Face wash, soap and cream in a box.'),
  ],
  plants: [
    comes(item('Rubber plant', '680', 8, 'Plants', 'plant', 'Likes bright rooms and a drink once a week. Comes with the pot.'), ['Small pot'], ['Big pot', 450]),
    item('Seedling trio', '350', 14, 'Plants', 'plant-small', 'Three young plants, ready to move to bigger pots.'),
    item('Market basket', '790', 12, 'Baskets', 'basket', 'Woven by hand. Holds a week of vegetables.'),
    item('Clay vase', '560', 10, 'Pottery', 'vase', 'No two are the same shape.'),
    item('Hand dipped candle', '220', 26, 'Crafts', 'candle', 'Made in small batches.'),
    item('Printed tote', '360', 20, 'Crafts', 'tote', 'Printed by hand on cotton canvas.'),
  ],
  kids: [
    item('Building blocks', '890', 15, 'Toys', 'blocks', 'Twenty four wooden pieces. For ages 3 and up.'),
    item('Rolling robot', '750', 9, 'Toys', 'robot', 'Pull back and let go. No batteries.'),
    comes(item('Mini shirt', '390', 22, 'Clothes', 'shirt', 'Soft cotton with room to grow.'), ['1 to 2 years'], ['3 to 4 years'], ['5 to 6 years']),
    item('Party cake', '1250', 5, 'Party', 'cake', 'Serves twelve small people or eight big ones.'),
    item('Play cushion', '640', 11, 'Room', 'cushion', 'For reading corners and pillow forts.'),
    item('Surprise box', '500', 18, 'Party', 'box', 'Five small toys, picked by age.'),
  ],
  gadgets: [
    comes(item('Studio headphones', '2450', 7, 'Audio', 'headphones', 'Closed back, with a cable that comes off.'), ['Black'], ['White']),
    item('Desk robot', '1350', 9, 'Collectibles', 'robot', 'Twelve centimetres tall, with arms that move.'),
    item('Desk lamp', '1190', 12, 'Desk', 'lamp', 'Three brightness levels.'),
    item('Mystery box', '990', 20, 'Collectibles', 'box', 'One figure from a set of eight.'),
    item('Dev mug', '420', 32, 'Desk', 'mug', 'Holds 400 ml.'),
    item('Pixel cap', '580', 13, 'Wear', 'cap', 'Stitched badge on the front.'),
  ],
  gifts: [
    comes(item('Solitaire ring', '3200', 4, 'Rings', 'ring', 'Comes in a small box.'), ['Size 6'], ['Size 7'], ['Size 8']),
    item('Keepsake box', '1450', 8, 'Keepsakes', 'box', 'Lined inside, with a ribbon.'),
    comes(item('Slim band', '1900', 9, 'Rings', 'ring-band', 'Plain, light, for every day.'), ['Size 6'], ['Size 7'], ['Size 8']),
    item('Table vase', '980', 6, 'Keepsakes', 'vase', 'For the flowers that come with it.'),
    item('Gift candle', '460', 21, 'Keepsakes', 'candle', 'Wrapped, with a blank card.'),
    item('Velvet cushion', '870', 7, 'Keepsakes', 'cushion', 'With piped edges.'),
  ],
}
export const samplesFor = (kind: string) => SAMPLES[kind] ?? SAMPLES.home

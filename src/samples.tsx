import { raw } from 'hono/html'
import { centavos, type NewProduct } from './data'

/** Sample pictures are drawings that use the shop's own colours, so nobody publishes borrowed photos by accident. */
const DRAWINGS: Record<string, string> = {
  mug: '<path class="b" d="M66 42h8a11 11 0 0 1 0 24h-8v-6h7a5 5 0 0 0 0-12h-7z"/><path class="a" d="M28 34h40v32a10 10 0 0 1-10 10H38a10 10 0 0 1-10-10z"/><path class="c" d="M28 34h40v7H28z"/>',
  vase: '<path class="c" d="M49 14h2v28h-2zM40 22l2-1 7 22-2 1zM60 20l-2-1-7 24 2 1z"/><circle class="b" cx="50" cy="14" r="6"/><circle class="b" cx="39" cy="20" r="5"/><circle class="b" cx="61" cy="19" r="5"/><path class="a" d="M42 40h16v8c12 6 14 30 4 38H38c-10-8-8-32 4-38z"/>',
  candle: '<path class="b" d="M50 16c7 8 7 15 0 18-7-3-7-10 0-18z"/><path class="c" d="M49 32h2v10h-2z"/><path class="a" d="M32 42h36v40H32z"/><path class="b" d="M32 54h36v14H32z"/>',
  lamp: '<path class="b" d="M37 18h26l12 32H25z"/><path class="c" d="M48 50h4v26h-4z"/><path class="a" d="M34 76h32v7H34z"/>',
  basket: '<path class="c" d="M28 44c0-34 44-34 44 0h-5c0-26-34-26-34 0z"/><path class="a" d="M20 44h60l-8 38H28z"/><path class="b" d="M22 52h56l-1 6H23zM25 66h50l-1 6H26z"/>',
  cushion: '<path class="a" d="M22 24c18 5 38 5 56 0-5 18-5 36 0 54-18-5-38-5-56 0 5-18 5-36 0-54z"/><path class="b" d="M50 36l15 15-15 15-15-15z"/>',
  loaf: '<path class="a" d="M16 54c0-26 68-26 68 0 0 7-5 8-5 8v16H21V62s-5-1-5-8z"/><path class="b" d="M32 44l6-6 8 12-6 5zM50 42l6-5 8 12-6 5z"/>',
  cake: '<circle class="b" cx="50" cy="22" r="6"/><path class="b" d="M22 40h56v12c-5 7-9 7-14 0-5 7-9 7-14 0-5 7-9 7-14 0-5 7-9 7-14 0z"/><path class="a" d="M22 58h56v22H22z"/><path class="c" d="M16 80h68v5H16z"/><path class="c" d="M49 28h2v12h-2z"/>',
  cookie: '<circle class="a" cx="50" cy="52" r="32"/><circle class="c" cx="39" cy="42" r="5"/><circle class="b" cx="60" cy="40" r="5"/><circle class="c" cx="63" cy="60" r="5"/><circle class="b" cx="44" cy="64" r="5"/>',
  jar: '<path class="c" d="M32 18h36v12H32z"/><path class="a" d="M30 32h40l4 10v36a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6V42z"/><path class="b" d="M26 50h48v20H26z"/>',
  shirt: '<path class="a" d="M36 20c6 9 22 9 28 0l22 13-9 17-9-5v38H32V45l-9 5-9-17z"/><path class="b" d="M41 48h18v18H41z"/>',
  cap: '<path class="a" d="M18 60c0-42 58-42 58 0z"/><path class="b" d="M52 60h28c10 0 12 9 8 10-18 0-28-3-36-10z"/><circle class="c" cx="47" cy="28" r="3"/>',
  tote: '<path class="c" d="M34 44V32a16 16 0 0 1 32 0v12h-4V32a12 12 0 0 0-24 0v12z"/><path class="a" d="M22 40h56l4 44H18z"/><circle class="b" cx="50" cy="62" r="11"/>',
  bottle: '<path class="c" d="M43 12h14v14H43z"/><path class="a" d="M40 28h20c10 6 10 12 10 18v36a5 5 0 0 1-5 5H35a5 5 0 0 1-5-5V46c0-6 0-12 10-18z"/><path class="b" d="M30 50h40v22H30z"/>',
  soap: '<rect class="a" x="18" y="42" width="64" height="34" rx="14"/><rect class="b" x="30" y="51" width="40" height="16" rx="8"/><circle class="c" cx="66" cy="28" r="6"/><circle class="b" cx="52" cy="22" r="4"/>',
  plant: '<path class="b" d="M50 58C30 56 24 40 26 26c16 2 24 14 24 32zM50 58c0-22 8-36 26-40 2 18-6 36-26 40z"/><path class="a" d="M30 58h40l-6 28H36z"/><path class="c" d="M28 56h44v7H28z"/>',
  blocks: '<path class="a" d="M16 52h32v32H16z"/><path class="b" d="M52 52h32v32H52z"/><path class="c" d="M50 14l18 34H32z"/>',
  robot: '<path class="c" d="M48 10h4v12h-4z"/><circle class="b" cx="50" cy="11" r="4"/><rect class="a" x="26" y="22" width="48" height="32" rx="7"/><circle class="b" cx="40" cy="38" r="5"/><circle class="b" cx="60" cy="38" r="5"/><path class="a" d="M32 58h36v26H32z"/><path class="c" d="M18 58h9v20h-9zM73 58h9v20h-9z"/>',
  headphones: '<path class="c" d="M18 58c0-54 64-54 64 0h-7c0-44-50-44-50 0z"/><rect class="a" x="14" y="52" width="18" height="32" rx="8"/><rect class="b" x="68" y="52" width="18" height="32" rx="8"/>',
  ring: '<path class="b" d="M50 12l14 12-14 16-14-16z"/><path class="a" d="M50 36a25 25 0 1 1 0 50 25 25 0 0 1 0-50zm0 8a17 17 0 1 0 0 34 17 17 0 0 0 0-34z"/>',
  box: '<path class="a" d="M20 44h60v40H20z"/><path class="c" d="M16 32h68v14H16z"/><path class="b" d="M45 32h10v52H45zM49 31c-20 0-22-18-10-16 7 1 11 9 11 16 0-7 4-15 11-16 12-2 10 16-10 16z"/>',
}
/** The same drawing as text, for the chat, which builds its product cards in the browser. */
export const drawingSvg = (name: string) => `<svg class="drawing" viewBox="0 0 100 100" aria-hidden="true">${DRAWINGS[name] ?? DRAWINGS.box}</svg>`
export function Drawing({ name }: { name: string }) {
  return <svg class="drawing" viewBox="0 0 100 100" aria-hidden="true">{raw(DRAWINGS[name] ?? DRAWINGS.box)}</svg>
}

const item = (title: string, price: string, stock: number, category: string, drawing: string, description: string): NewProduct =>
  ({ title, price: centavos(price)!, stock, category, description, image: `sample:${drawing}`, visible: 1 })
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
    comes(item('Long sleeve shirt', '780', 16, 'Shirts', 'shirt', 'Ribbed cuffs and a print on the chest.'), ['Small'], ['Medium'], ['Large']),
    comes(item('Washed cap', '560', 14, 'Caps', 'cap', 'Soft crown, already worn in for you.'), ['Blue'], ['Black']),
    item('Weekend tote', '890', 9, 'Bags', 'tote', 'The bigger one, with a zip pocket inside.'),
  ],
  beauty: [
    comes(item('Gentle face wash', '390', 28, 'Face', 'bottle', 'For daily use. No added scent.'), ['150 ml'], ['300 ml', 260]),
    item('Oat soap bar', '145', 60, 'Body', 'soap', 'A mild bar with ground oats. 100 g.'),
    item('Overnight cream', '620', 18, 'Face', 'jar', 'A rich cream for the end of the day. 50 g.'),
    item('Hair oil', '450', 22, 'Hair', 'bottle', 'Two drops on damp ends. 60 ml.'),
    item('Bath candle', '330', 16, 'Home', 'candle', 'Lightly scented. Burns for about 20 hours.'),
    item('Care gift set', '1180', 7, 'Gifts', 'box', 'Face wash, soap and cream in a box.'),
  ],
  plants: [
    comes(item('Rubber plant', '680', 8, 'Plants', 'plant', 'Likes bright rooms and a drink once a week. Comes with the pot.'), ['Small pot'], ['Big pot', 450]),
    item('Seedling trio', '350', 14, 'Plants', 'plant', 'Three young plants, ready to move to bigger pots.'),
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
    comes(item('Slim band', '1900', 9, 'Rings', 'ring', 'Plain, light, for every day.'), ['Size 6'], ['Size 7'], ['Size 8']),
    item('Table vase', '980', 6, 'Keepsakes', 'vase', 'For the flowers that come with it.'),
    item('Gift candle', '460', 21, 'Keepsakes', 'candle', 'Wrapped, with a blank card.'),
    item('Velvet cushion', '870', 7, 'Keepsakes', 'cushion', 'With piped edges.'),
  ],
}
export const samplesFor = (kind: string) => SAMPLES[kind] ?? SAMPLES.home

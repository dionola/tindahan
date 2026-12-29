# Tindahan

**Your own online shop, set up in your browser, for ₱0 a month.**

Tindahan is Filipino for "shop". It is for small sellers who want their own shop, without a developer and without a
monthly bill.

![The eight looks: Photo, Minimal, Big type, Magazine, One ink, Paper, Collage and Screen](docs/images/looks.webp)

## What you get

- **A guided setup.** Nine short steps: name, logo, look, sign-in, payments, delivery, products, assistant, open.
- **Eight looks you can change.** Photo, Minimal, Big type, Magazine, One ink, Paper, Collage and Screen: the same
  eight themes as the Diurne suite. Colours, lettering, corners, spacing and layout, with your real shop as a live
  preview. It can take the colours from your logo, and it keeps words readable whatever you pick.
- **Cash on delivery.** GCash, Maya and bank transfer also work: shoppers see your details and send it themselves.
- **One inbox.** Chats, contact form messages and emails on one page.
- **An assistant that answers first.** It knows your products, delivery fees and rules, and hands over to you when
  someone asks for a person. It cannot change orders or invent prices.
- **Orders, stock and products.** Sizes and colours each have their own stock and price. Upload a spreadsheet, text
  shoppers an update, download your orders. Two people cannot buy the last item.
- **Your pages.** Links to Facebook, Instagram and TikTok, and a "Message us on Facebook" button.
- **A cost page** that shows what you have used, with your own monthly maximum for the assistant.

![Choosing a look](docs/images/setup.webp)

![Answering a shopper](docs/images/inbox.webp)

## What it costs

| Your shop | Hosting | Assistant | A month |
|---|---|---|---|
| New or quiet | Free, up to 100,000 requests a day | Free, roughly 1,000 replies a day | **₱0** |
| Busy | Cloudflare's paid plan, about ₱320 ($5) | The same free amount, then under ₱1 per 100 replies | **₱320 and up** |

Your own web address is optional and extra. On the free plan nothing can be charged: when a free amount runs out,
that part waits until the next day, and chats go straight to your inbox. Prices checked on 22 December 2026, at
about ₱64 to the dollar.

## Set it up

You need a free [Cloudflare](https://dash.cloudflare.com/sign-up) account and a free
[GitHub](https://github.com/signup) account.

1. Press the button and sign in. When it asks for `SETUP_CODE`, make one up (8 characters or more) and remember it.

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dionola/tindahan)
2. Open your new shop address and type your setup code.
3. Follow the nine steps. Have your logo, a few product photos, your prices and your GCash number ready.
4. Press **Open my shop**, and place one test order yourself.

Save the recovery code it gives you. It is the only way back in if you lose your device.

**To receive emails in your inbox** you need your own web address on Cloudflare: open Email Routing and send the
address you want to this Worker.

**[Read the full guide](docs/guide.md)** for every step with pictures: photos, products, spreadsheets, orders, the
assistant, your own web address, and what to do when something goes wrong.

## Using it every day

Add `/admin` to your shop address and sign in with your fingerprint or face.

| To | Do this |
|---|---|
| Add products | **Products**, then **Add a product**. For a long list, **Add many** takes a spreadsheet |
| Send an order | **Orders**, then **Mark as packed**, **on the way** and **delivered**. **Text an update** writes the message for you |
| Record a payment | **Orders**, then **Mark as paid** once the money arrives |
| Answer a shopper | A number on **Inbox** means someone is waiting. The assistant steps back when you reply |
| Change the shop | **Look** has colours and layout. **Settings** has logo, payments, delivery and what the assistant knows |
| Take a break | **Home**, then **Close it for now** |

## Not included yet

- Card payments. [PayMongo](https://www.paymongo.com/) would be the first one.
- Facebook messages inside the inbox. Meta has to approve each app first, so for now the button opens Messenger.
- Sending emails to shoppers. The order page shows progress, and you can text an update.

## For developers

One Cloudflare Worker in TypeScript, server-rendered with [Hono](https://hono.dev/), and one D1 database. No
framework in the browser. See [how it works](docs/how-it-works.md).

```sh
pnpm install
cp .dev.vars.example .dev.vars   # set SETUP_CODE
pnpm dev                         # http://localhost:8787
pnpm test                        # rules and database
pnpm test:assistant              # scores the chat assistant on the real model (uses about 800 of the free 10,000 units)
pnpm test:browser                # sets up a shop and buys from it (needs `pnpm dev` on an empty database)
pnpm record:docs                 # records the pictures in docs/images again (needs cwebp)
```

The chat assistant needs `wrangler login`, because the AI model always runs on Cloudflare.

MIT licence.

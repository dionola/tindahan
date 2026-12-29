# The full guide

Everything an owner needs, from an empty account to a running shop. No code.

- [Before you start](#before-you-start)
- [Create your shop](#create-your-shop)
- [The nine setup steps](#the-nine-setup-steps)
- [Photos](#photos)
- [Products](#products)
- [Orders](#orders)
- [Messages and the assistant](#messages-and-the-assistant)
- [Changing the shop](#changing-the-shop)
- [Signing in, and getting back in](#signing-in-and-getting-back-in)
- [Your own web address and email](#your-own-web-address-and-email)
- [Cost and limits](#cost-and-limits)
- [Backing up or removing the shop](#backing-up-or-removing-the-shop)
- [When something goes wrong](#when-something-goes-wrong)

## Before you start

Have these ready:

- a free [Cloudflare](https://dash.cloudflare.com/sign-up) account, which runs the shop
- a free [GitHub](https://github.com/signup) account, which keeps your copy of it
- your logo, if you have one
- a photo, a price and the stock for a few products
- your GCash, Maya or bank details, if you want to accept them

## Create your shop

1. Open the [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/dionola/tindahan) page and sign in.
2. Connect your GitHub account when it asks.
3. For `SETUP_CODE`, make up a code of at least 8 characters. Write it down. It unlocks the setup, once.
4. Start the deployment and wait for it to finish. Cloudflare then shows your shop's address, which ends in `workers.dev`.
5. Open that address, type your setup code and press **Start**.

![The first screen asks for your setup code](images/guide/code.webp)

## The nine setup steps

You can stop at any point and carry on later. The preview on the right is your real shop, and it changes as you type.
**Computer** and **Phone** above it switch the size.

| Step | What to do |
|---|---|
| 1. Name | Your shop's name, one line about it, what you sell, and a mobile number or email for shoppers |
| 2. Logo | Choose a logo, and a big picture for the top of the page if you like. Both are optional |
| 3. Look | Pick one of eight looks: Photo, Minimal, Big type, Magazine, One ink, Paper, Collage or Screen. Then change colours, lettering, corners, spacing and layout |
| 4. Sign-in | Use the fingerprint, face or PIN of your device. **Save the recovery code it shows. It is shown once** |
| 5. Payments | Cash on delivery works right away. Switch on GCash, Maya or bank transfer to show your details |
| 6. Delivery | Tick the areas you deliver to and set each fee. You can add free delivery from an amount, and free pick-up |
| 7. Products | Add one by hand, upload a spreadsheet, or try six samples |
| 8. Assistant | Tell it your rules, one per line: returns, custom orders, opening hours. Add your social pages |
| 9. Open | Check the list and press **Open my shop** |

![Choosing a look, with the preview beside it](images/guide/look.webp)

![Payments](images/guide/payments.webp)

![Delivery areas and fees](images/guide/delivery.webp)

![Ready to open](images/guide/open.webp)

Place one order yourself before you share the link, so you see what shoppers see.

## Photos

There are three places for pictures:

| Picture | Where | Good to know |
|---|---|---|
| Logo | **Settings**, then **Logo and picture** | PNG, JPG, WebP or SVG. A see-through background looks best |
| Big picture for the home page | The same page | A wide photo of your products or place |
| Product photo | **Products**, open the product, **Choose a photo** | One photo for each product |

To add a product photo:

1. Open **Products** and press **Add a product**, or open one you already have.
2. Press **Choose a photo**. On a phone you can take one or pick from your gallery.
3. Wait for the small picture to appear. That means it is uploaded.
4. Press **Save product**.

To change a photo, choose another one. To take it off, press **Remove**. Then save.

![Choosing a logo](images/guide/logo.webp)

**You do not need to shrink photos first.** The shop does it in your browser before uploading: product photos to
1,200 pixels on the longest side, big pictures to 1,600, logos to 512. In one test, a 1.1 MB phone photo became 54 KB.

**For good photos:** use daylight, a plain background, and the same distance for every product. Tall or square photos
fit best. **Look**, then **Layout**, sets the shape for all product photos.

**HEIC photos** from an iPhone may not open on a computer. Save them as JPG first.

## Products

**One at a time.** Press **Add a product**, then fill in a photo, name, price and how many you have. Category and
description are optional, but they help shoppers and the assistant find things. Untick **Show it in the shop** to hide it.

**Sizes and colours.** Open **Sizes, colours or other options**. Type the sizes and colours, press **Make the list**,
and give each one its stock. Leave a price empty to use the main price.

![Sizes and colours, each with its own stock](images/guide/options.webp)

**Many at once.** Press **Add many**, then **Download the template**. Fill it in with Excel or Google Sheets, save it
as CSV and upload it.

| Column | Needed | Example |
|---|---|---|
| Name | Yes | Plain shirt |
| Option | No | Small |
| Price | Yes | 350 |
| Stock | No, 0 if empty | 8 |
| Category | No | Shirts |
| Description | No | Soft cotton. |

- Use one row for each size or colour, with the same name.
- Rows with a mistake are skipped and listed with their row number. The rest are saved.
- A product with the same name is updated, not added twice, and keeps its photo.
- Up to 500 products in one file. Photos cannot go in the spreadsheet: open each product to add one.

![Adding products, with skipped rows explained](images/guide/products.webp)

## Orders

![An order waiting to be packed](images/guide/orders.webp)

1. A new order shows a number beside **Orders**.
2. Press **Mark as packed**, then **Mark as on the way**, then **Mark as delivered**.
3. **Text an update** opens your messages app with the text written. **Copy the update** is for Messenger or Viber.
4. Press **Mark as paid** when you have the money. For GCash, Maya and bank transfer, check that it arrived first.

The shopper sees the progress on their own order page. **Cancel** puts the items back in stock. **Download all** saves
your orders as a spreadsheet.

Shoppers are not emailed, so text them when something changes.

## Messages and the assistant

![A chat, answered first by the assistant and then by the owner](images/guide/inbox.webp)

Chats, contact form messages and emails all arrive in **Inbox**. A number means something is unread.

- The assistant answers chats first, from your products, delivery fees, payment settings and rules.
- It hands the chat to you when someone asks for a person. You reply in the same window.
- After you reply it stays quiet. Press **Let the assistant answer again** to bring it back.
- Press **Mark as finished** when you are done.

To teach it something, open **Settings**, then **Assistant and pages**, and add a line under **Things it should know**.
To switch it off, untick **Let the assistant answer first**. Chats then come straight to you.

## The eight looks

The looks are the same eight themes as the Diurne suite. Each one changes the colours, lettering, shapes and layout,
and works on every page of the shop.

| Look | The idea | Suggested for |
|---|---|---|
| Photo | The picture is the page: edge-to-edge photos on a dark ground | Beauty and wellness |
| Minimal | Warm paper, light type, hairlines and a lot of air | Home and decor |
| Big type | Two colours and enormous heavy letters, turned over at each section | Clothes and accessories |
| Magazine | Warm paper, serif headlines, hairlines and italic notes | Food and baking |
| One ink | A single colour printed in dots on cream paper | Plants and crafts |
| Paper | Tickets on brown card, set in fat serif and typewriter | Jewellery and gifts |
| Collage | Cut out and stuck down, a little crooked | Toys and kids |
| Screen | A green terminal in the dark, with scanlines | Gadgets and collectibles |

## Changing the shop

| To change | Go to |
|---|---|
| Name, tagline, contact details | **Settings**, then **Your shop** |
| Logo, big picture, welcome words, announcement bar | **Settings**, then **Logo and picture** |
| Colours, lettering, layout | **Look** |
| Ways to pay | **Settings**, then **Getting paid** |
| Areas, fees, free delivery, pick-up | **Settings**, then **Delivery** |
| Assistant, Facebook, Instagram, TikTok | **Settings**, then **Assistant and pages** |

To take a break, press **Close it for now** on **Home**. Press **Open it** when you are back.

![The home page of the dashboard](images/guide/home.webp)

## Signing in, and getting back in

Add `/admin` to your shop's address and sign in with your fingerprint, face or PIN.

- **Add a second device.** Open **Settings**, then **Signing in**, on that device. Your phone and your computer is a good pair.
- **Lost your device?** On the sign-in page, open **Use my recovery code**.
- **Lost the code too?** There is no other way in. While you can still sign in, you can make a new code under **Signing in**.
- **Moved to a new web address?** Sign-in belongs to the old one. Use your recovery code once, then add your device again.

## Your own web address and email

Both are optional. You need a domain name that is managed in your Cloudflare account. The name costs money each year.

**Address:** in Cloudflare, open your Worker, then **Settings**, then **Domains & Routes**, and add your domain. Do this
before you set up sign-in if you can.

**Email:** in Cloudflare, open your domain, then **Email Routing**, and send the address you want to this Worker. Emails
then arrive in your **Inbox**. Attachments are not kept.

## Cost and limits

A new or quiet shop costs ₱0. **Cost** in your dashboard shows what you have used.

| Free each day | Amount | When it runs out |
|---|---|---|
| Visits | 100,000 requests | The shop shows an error until 8 AM Philippine time |
| Assistant | Roughly 1,000 replies | Chats go straight to you until 8 AM |

Storage is 500 MB free in total, enough for well over a thousand photos. A busy shop can move to Cloudflare's paid plan,
about ₱320 ($5) a month. The assistant never spends money unless you set a monthly limit under **Assistant and pages**.

## Backing up or removing the shop

**Back up.** **Download all** on the Orders page saves your orders. For everything, a developer can run
`pnpm exec wrangler d1 export DB --remote --output shop.sql`.

**Remove.** In Cloudflare, delete the Worker, then delete its D1 database. This deletes your products, orders and
messages for good, so download your orders first.

## When something goes wrong

| What you see | What to do |
|---|---|
| "This shop has no setup code yet" | In Cloudflare, open the Worker, then **Settings**, then **Variables and Secrets**, and add a secret called `SETUP_CODE` |
| "This picture could not be opened" | Save the photo as JPG or PNG and try again |
| "The first row needs the headings Name and Price" | Download the template and copy your products into it |
| Visitors cannot see the shop | It is still closed. Open **Home** and press **Open it** |
| The assistant does not answer | Look at **Cost**. The free amount may be used up, or it may be switched off |
| The sign-in button does nothing | Your browser may not support it. Use your recovery code |

Something else? [Open an issue](https://github.com/dionola/tindahan/issues).

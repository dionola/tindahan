# How it works

```
Shopper / owner ──> Worker (Hono, TypeScript)
                     ├── D1: settings, products, photos, orders, inbox, AI use
                     ├── Workers AI: the chat assistant (Gemma 4 26B)
                     └── static files: styles, fonts, two small scripts
Email Routing ─────> the same Worker ──> inbox
```

| File | What it does |
|---|---|
| `src/index.tsx` | Every route: shop, setup, dashboard |
| `src/theme.ts` | The eight looks, after the Diurne suite's themes. Runs in the Worker and in the browser, so the preview is exact |
| `public/samples/` | Real sample product photos: mostly from Tahanan's catalogue fixture, plus Wikimedia Commons photos, all credited in `CREDITS.md` |
| `src/data.ts` | Settings, products, search, orders |
| `src/helper.ts` | The assistant and its spending limit |
| `src/inbox.ts` | Conversations from chat, form and email |
| `src/warm.ts` | Draws a few pretend pages at start, so first visits are quick |
| `src/auth.ts` | Setup code, passkeys, recovery code, rate limits |
| `src/shop.tsx`, `src/owner.tsx` | The pages |
| `scripts/record-docs.mjs` | Records the pictures in `docs/images` and the owner's guide from a shop set up from scratch |

## Decisions

**Everything in one database, photos included.** Cloudflare's photo storage (R2) has to be switched on separately,
which is one more thing for an owner to get stuck on. Photos are made smaller in the browser first (under 500 KB),
so the free 500 MB holds well over a thousand.

**Pages are drawn on the server.** The right look is there from the first moment, search engines can read it, and
the shop still works when scripts fail. The free plan allows 10 ms of computing per request, so:

- the passkey and email libraries are separate files that load only when needed;
- prices and dates are formatted by hand, because the built-in formatter loads a large language library;
- a few pretend pages are drawn while a fresh copy of the Worker starts (`src/warm.ts`), so the first visitor does not pay for it.

Measured on the free plan with 300 steady visits: 3 ms for a typical page, about 1 visit in 16 over 10 ms, 20 ms at
worst, and none refused. Before these changes the worst was 55 ms. A shop that ever sees "Worker exceeded resource
limits" should move to the $5 plan.

**A theme is data, not code.** A look is a list of choices with fixed answers, and the eight presets follow the
Diurne suite: Photo, Minimal, Big type, Magazine, One ink, Paper, Collage and Screen. `parseTheme` turns any input
into a complete, safe theme. Text colours that would be hard to read are adjusted until they reach a contrast of 4.5.
Each preset's own motif (ticket notches, scanlines, stickers, halftone dots) is plain CSS keyed by `data-preset`, so
changing colours or lettering keeps it.

**Stock is protected by the database.** The order, its lines and the stock change are one transaction, and stock has
a rule that it cannot go below zero. Each size or colour has its own stock, and the product shows their total.

**The owner has no password.** The setup code works only until there is an owner. After that it is a passkey, or a
recovery code that is replaced each time it is used.

**Code checks the assistant.** Every peso amount in a reply must appear in the shop's settings, a search result or
the shopper's message. Asking for a person is handled by code, because in testing the model once promised to pass a
message on and did not.

**The assistant's budget.** Each day's use is recorded in Cloudflare's own units. It stops just before the free daily
amount, unless the owner has set a monthly maximum. If the count cannot be read, it stays off. When a reply takes
longer than 5 seconds a second try starts, and both are counted.

See [model tests](model-tests.md) for how the model was chosen.

# Running cost

Measured 27 December 2026 on a production build, phone size, empty cache: one visitor scrolls the whole landing page, draws eight strokes, and opens a match.

| Per visitor | Typical visit | Most a visitor can load |
|---|---|---|
| Data | 1.83 MB | 4.3 MB (all 60 photos) |
| Requests | 66 | about 111 |

The matcher runs on the visitor's device, so there is no model server and no charge per drawing.

| Per 1,000 visitors | Typical | Most |
|---|---|---|
| Vercel, Singapore prices, no free allowance used | $0.46 | $0.98 |
| Cloudflare Pages, static files only | $0.00 | $0.00 |

Prices: [Vercel Singapore](https://vercel.com/docs/pricing/regional-pricing/sin1) ($0.16 per GB, $2.60 per million requests, checked 27 December 2026) and [Cloudflare Pages](https://developers.cloudflare.com/pages/functions/pricing/) (static requests free and unlimited). Vercel's Pro plan fee, tax, staff time and payment fees are not included. No money has been raised, because checkout is simulated.

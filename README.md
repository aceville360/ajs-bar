# AJ's Bar — Mobile Bar & Mixology

The portfolio and quote-request website for **Julius Atukunda / AJ's Bar**, Kampala. The site uses the real supplied logo, event photography, AJ's Bar cocktail menu and WhatsApp number. It is hand-built HTML, CSS and vanilla JavaScript with **no runtime dependencies and no build step**.

The primary conversion path stays simple: discover the experience → picture the bar → browse the drinks → request a tailored quote. There are no public price lists or fixed package rates.

## Preview it now

```bash
cd julius-atukunda
npm start
```

Open **http://127.0.0.1:4173**. Node 18+ is required; there is nothing to install.

`npm start` also runs the small quote endpoint. On-site quote form requests are validated and appended to [`leads/quotes.jsonl`](leads/quotes.jsonl). That folder is never served publicly and is ignored by Git. Without a working endpoint, the form falls back to a ready-to-send WhatsApp message.

Preview captures of the current build are in [`preview/`](preview/).

## Live site

- **Hostinger site:** <https://antiquewhite-cormorant-104433.hostingersite.com/> (temporary Hostinger domain)
- **GitHub Pages mirror:** <https://aceville360.github.io/ajs-bar/>
- **Repository:** <https://github.com/aceville360/ajs-bar>
- **Hostinger deployment:** connected to GitHub account `aceville360`, repository `ajs-bar`, branch `main`, source directory `./`, root directory `public_html`; auto-deployment enabled from the Hostinger GIT page.

Both hosts are static hosting. On those hosts the on-site quote form skips the unavailable `api/quote` route and presents its built-in WhatsApp handoff immediately; the bundled `/api/quote` inbox works when the site is served with `npm start`, or when you connect a compatible form function. When a custom domain is connected to Hostinger, update the canonical/Open Graph URLs in `index.html` and this section.

## What changed from the placeholder build

- Official **AJ's Bar logo** extracted from `logo ajs bar.pdf` into a transparent neon mark (`assets/images/ajs-mark.png`) and full logo (`assets/images/ajs-logo-full.png`).
- **WhatsApp number** updated to `+256 779 858 462`; the footer also offers a click-to-call link.
- **12 real event/photography slots** filled and optimised, plus six drink images for the menu cards.
- **Real AJ's Bar menu** from the supplied green Cocktail Menu: Pure Bliss, Darwin on the Rocks, Something Blue, Midnight Mischief, Golden Glow and Favour's Choice — with no prices.
- **Navigation now mirrors the reference site**: solid sticky top bar with logo, visible links, quote CTA and menu icon on desktop; a brass **slide-out drawer from the right** with large navigation links; the link sequence reveals as the drawer opens; a soft page-dimming backdrop. The same drawer works on mobile.
- Pill buttons, a scrolling `Sip · Relax · Enjoy · Good drinks. Great vibes.` ribbon and scroll-reveal motion now echo the reference's feel.

## Content and asset map

### Photo slots

Each slot is configured in [`assets/content.js`](assets/content.js) → `photoSlots`. Replace a `src`/`alt` pair there to swap the image anywhere it is used. Filenames do not need to keep the `PHOTO_xx` pattern.

| Slot | Source supplied by Julius | Where it appears |
| --- | --- | --- |
| `PHOTO_01` | `ce68e711…` green cocktail on the bar | Hero backdrop |
| `PHOTO_02` | `0a513823…` white wedding bar, "Stejan Weds Faith" | Weddings & Kwanjula card |
| `PHOTO_03` | `229c80c3…` blue-orange layered cocktail | Corporate events & launches card |
| `PHOTO_04` | `82b19e5a…` "Maddy @ 70" garden bar | Private parties & birthdays card |
| `PHOTO_05` | `abb45dc6…` styled white multi-shelf back bar | Custom brand activations card |
| `PHOTO_06` | `05c1c14b…` white bar with eucalyptus and glassware | Setup tab 1 — The Signature Bar |
| `PHOTO_07` | `c4ac61ca…` bartender at the garden bar | Setup tab 2 — The Garden Bar |
| `PHOTO_08` | `f67fbefb…` bartender at a compact bar station | Setup tab 3 — The Bartender's Station |
| `PHOTO_09` | `c8481e6a…` wide twin-counter "Maddy @ 70" bar | Setup tab 4 — The Full Takeover |
| `PHOTO_10` | `64c1b087…` green AJ's Bar Cocktail Menu card | Menu section aside |
| `PHOTO_11` | `c4ac61ca…` (tighter crop) bartender in action | About Julius |
| `PHOTO_12` | `0081e801…` red cocktail detail | Quote form backdrop |

`PHOTO_07` and `PHOTO_11` use different crops of the same garden-bar photograph. Replace either with a dedicated portrait or additional event photo as soon as one is available. The source photos live in the original Downloads folder; the files in `assets/images/` are compressed, sRGB, EXIF-stripped copies.

### Trust strip images

The four "what we bring" cards use dedicated crops and compositions rather than icons alone:

| Image | Made from | Fit |
| --- | --- | --- |
| `trust-bars.jpg` | Wedding bar photo `0a513823…` | **Custom mobile bars** — framed white bar with flowers |
| `trust-glassware.jpg` | Iced mint-and-lime serve `5cdd9296…` | **Glassware & ice** — cold glass, ice, mint and lime |
| `trust-menu.jpg` | The supplied green menu `64c1b087…`, composed as a full poster on a deep-green field | **Signature menus** — shows every menu item without cutting text |
| `trust-mixologists.jpg` | Bartender crop from `c4ac61ca…` | **Trained mixologists** — preparation in progress |

These were cropped/composed from the supplied assets; no new AI-generated imagery was created for the trust strip. Edit their `src`/`alt` attributes directly in the trust section of `index.html` if replacements are needed.

### Logo

- `assets/images/ajs-mark.png` — transparent neon glass emblem, used beside the header wordmark.
- `assets/images/ajs-logo-full.png` — full transparent AJ's Bar / Lifestyle Drinks logo, used in the footer.
- `assets/images/favicon-ajs.png` and `apple-touch-icon.png` — generated from the official mark.

The supplied PDF was a phone screenshot; the phone UI was cropped away and the black background converted to alpha. If a vector logo arrives later, replace those two PNGs and adjust `logo` in `content.js`.

### Menu

The six items are in [`assets/data/menu.json`](assets/data/menu.json), and the menu section reads this file at runtime:

```json
{
  "id": "pure-bliss",
  "name": "Pure Bliss",
  "category": "signature",
  "ingredients": ["Vodka", "Coffee liqueur", "Baileys Irish Cream", "Chocolate syrup"],
  "note": "Rich, creamy and dessert in a glass.",
  "image": "assets/images/drinks/pure-bliss.jpg",
  "alt": "Chocolate-drizzled creamy cocktail in a rocks glass"
}
```

- Categories come from the `categories` array. Current filters: **Signature Cocktails (4)** and **Zero-Proof / Mocktails (2)**. No "Local Infusions" category was invented because the supplied menu contains none.
- Ingredient names and spellings follow the supplied menu. `Golden Glow` and `Favour's Choice` are the two non-alcoholic serves.
- Drink photos are illustrative supplied imagery. Swap `image`/`alt` per item if an exact photo of that serve becomes available.
- No prices appear in `menu.json`, the menu photographs, or the page. Keep it that way if the pricing model remains quote-only.

### WhatsApp and social links

`whatsappNumber` is `256779858462` in [`assets/content.js`](assets/content.js). It powers quick quotes, the footer/FAB links and the pre-filled form handoff. The contact phone also appears in the footer and structured data.

Instagram and TikTok handles were not supplied, so the footer keeps clearly marked `@handle to add` placeholders. Add full URLs under `socials` in `content.js` to activate them.

## Feature notes

- Sticky top navigation with active-section highlighting and smooth anchor scrolling.
- Right-hand slide-out drawer (accessible `<dialog>`) with animated panel, staggered link reveals, backdrop close, `Esc` close and focus-safe native modal behaviour. Opened by the menu icon on every screen size.
- Four service cards pre-select the matching event type in the quote form.
- Four setup tabs (arrow-key accessible) pre-select the chosen bar style.
- JSON-driven, filterable six-item menu with real drink photography.
- On-site quote form with client + server validation, date guards, error messages, success state and a local lead inbox.
- WhatsApp Quick Quote links plus a "Send via WhatsApp" button that pre-fills every form field into a structured message.
- Self-hosted Cormorant Garamond + Manrope fonts (SIL OFL licences included in `assets/fonts/`), inline SVG icons and full `prefers-reduced-motion` support.
- Scrolling brand ribbon (`Sip · Relax · Enjoy`) mirroring the reference site's moving type; pauses on hover and stops for reduced-motion users.

## File map

```text
julius-atukunda/
├── index.html                    Page structure and copy
├── server.mjs                    Zero-dependency preview server + POST /api/quote
├── package.json                  npm start / dev / check scripts
├── assets/
│   ├── content.js                ← WhatsApp, socials, logo + photo slot paths
│   ├── data/menu.json            ← AJ's Bar menu data
│   ├── styles.css                Hand-built mobile-first design system
│   ├── app.js                    Navigation, drawer, tabs, menu, quote flow
│   ├── fonts.css + fonts/        Locally bundled WOFF2 files + OFL licences
│   └── images/                   Logo, favicon, PHOTO_01–12 and drinks/
├── leads/                        Local quote inbox (ignored by Git)
├── preview/                      Current desktop + mobile captures
├── scripts/
│   ├── check.mjs                 Static integrity checks
│   └── qa-browser.mjs            Optional Chrome DevTools QA helper
├── social/
│   ├── social-media-blueprint.md  The 3-agent social loop
│   └── review-queue-template.csv  Importable review-queue rows
└── README.md
```

## Quote flow in detail

1. **On-site submit** — validates required fields, sends JSON to `quoteEndpoint`.
   - The included server writes a record, and returns `201 { "ok": true, "id": "…" }`.
   - Success replaces the form with a confirmation and "Start another request".
   - If the endpoint is missing/unreachable (common on static hosting), the form stays filled and a prominent **Open WhatsApp with my details** button appears, plus a copy-details button. Nothing is silently discarded.
   - The frontend verifies the JSON response `{ "ok": true }`, so a host that rewrites missing routes to `index.html` cannot produce a false success message.
2. **Send via WhatsApp** — validates the same fields and opens `wa.me/256779858462` with name, phone, optional email, readable date, event type, guest count, location, bar style and notes.
3. **Quick Quote** — opens WhatsApp with a short generic opener on the same number.

To connect a serverless form function, return a 2xx JSON response with `{ "ok": true }` for a valid POST. No CORS is required when it lives on the same origin. The included server serves only `/`, `/index.html` and `/assets/**`; `/leads`, `/server.mjs` and traversal attempts return 404.

## Checks

```bash
npm run check
```

This checks required section IDs, navigation labels, menu data + images, all 12 photo slots, local asset/font files, official logo/phone facts, the quote-only pricing guard, server boundaries and the social docs. Browser QA is optional and documented at the top of [`scripts/qa-browser.mjs`](scripts/qa-browser.mjs).

## Deployment notes

- Any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages, cPanel) can publish this folder. No build command is needed.
- For public **on-site form** submissions, point `quoteEndpoint` at a same-origin function or deploy the included server. On static-only hosting without an endpoint, the form truthfully becomes a WhatsApp handoff.
- Keep `leads/` private if using `server.mjs`. Never serve the project root as static files; the included server already restricts access.
- The canonical URL, Open Graph image and structured data point at the GitHub Pages address `https://aceville360.github.io/ajs-bar/`. Update those four URLs if a custom domain is added.
- Confirm consent for identifiable guests and the personalised names on event bars before running paid ads with those photos. The supplied photos include bottles of third-party brands; they are used as event context, not as endorsements.
- Instagram/TikTok handles remain the only placeholder content. Add them in `content.js`.

## Social media agents

The three-agent loop — Content Strategist → Copy & Hashtag → Approval & Publisher — is documented in [`social/social-media-blueprint.md`](social/social-media-blueprint.md), with an importable queue in [`social/review-queue-template.csv`](social/review-queue-template.csv). It is a blueprint and review-queue template, not a live posting integration; no social account credentials are included.

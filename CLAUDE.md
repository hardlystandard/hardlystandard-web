# hardlystandard-web (interim site, not live)

**Status: dormant since 2026-12-11.** The owner flipped hardlystandard.com back to the original site in `hardlystandard/hardlystandard-site` (local checkout `~/sites/hardlystandard/hardlystandard-site`), which is where site work happens now. This repo's Worker only serves a noindexed workers.dev preview. Don't add a custom domain here.

Interim marketing site for Hardly Standard LLC. Plain static site plus one small Cloudflare Worker, no framework. Small side business, no paying customers yet. Move fast, don't add process.

This repo replaced `hardlystandard/hardlystandard-site` (the quote-to-order positioning) from 2026-12-05 to 2026-12-11, to keep the site clear of the owner's day job. The positioning and copy rules below describe that interim site and do not apply to the live one.

## Working style
- Just do the work. Build, run the tests, commit, push to `main`. No review gates, no asking before commits or deploys.
  - This is the pre-revenue setting. Once the site is bringing in real inquiries or clients, the owner will tighten it. If that day looks like it has arrived and this line hasn't changed, say so.
  - Anything touching `worker/index.js` or the inquiry forms gets a real end-to-end check (tests plus a submit through both the JS and no-JS form locally) before it goes to `main`.
- Keep replies brief. Don't narrate safety or justify routine actions. Just do it and report the result.
- Give exact click paths for any dashboard step (Cloudflare, Google, GitHub).
- GitHub on the owner's Mac: `gh auth setup-git` is done, so terminal `git clone`/`pull`/`push` work without password prompts. If one ever asks for a password, the fix is `gh auth setup-git`, not a password or token. GitHub Desktop is the fallback.
- Never put instructions inside a permission/credential form's text; say them in a normal reply first.

## Layout
- `src/content.py`: KINDS (sections of /build, each with a demo), WHO (hero picker), PRODUCTS (apps), DEMOS (server-rendered demo descriptions).
- `src/build.py`: templates, pages, JSON-LD, sitemap, llms.txt. `python3 src/build.py` writes `dist/client/` (gitignored).
- `public/`: site.css, fx.js (demos: endpaper, configurator = keyboard builder, board, pipeline), home.js (hero picker, physics pile, scroll story), fonts, images, `_headers`.
- `worker/index.js`: redirects for the old site's URLs (`/solutions*`, `/work*`, `/products*`, `/about`, `/demos*`), `POST /api/inquiry`, static assets, and `X-Robots-Tag: noindex` on workers.dev.
- Tests: `node test/worker.test.mjs` (33, all must pass).
- Spam: `spamReason` in `worker/index.js` refuses sales pitches (seller-voice phrases plus the services they sell) and link spam with a visible 422 that gives the inbox address, and logs only the reason. The spam seen so far is typed-style SEO and marketing pitches, which the honeypot can't catch. Add patterns there when a new kind gets through, with a test for it and for a legitimate message that must still pass.

## Pages
`/`, `/build`, `/apps`, `/apps/endpaper`, `/apps/awayfold`, `/apps/summers-end`, `/small-builds`, `/approach`, `/after-launch`, `/start`, `/accessibility`, `/privacy` (plus `/sent`, 404). Summer's End is an unreleased game; its page is written from the game repo's own docs (`~/Documents/Summer's End/game`: README, STATUS, DECISIONS), so check facts there, keep the status "in development" until it ships, and don't give away the story. Its screenshots come from that repo's `tests/evidence`. App Store links go in a product's `app_store` field. A product can set `os`, `image_size`, and `card` (the 4:3 image for `/apps` and the home tile).

## Deploys
- Worker `hardlystandard-web` (`wrangler.jsonc`). Cloudflare Workers Builds deploys it on every push to `main` (build `python3 src/build.py`, deploy `npx wrangler deploy`).
- It has no Resend key; inquiries relay through the `INQUIRY_RELAY` service binding to the `hardlystandard-site` Worker, which sends them. Don't delete that Worker while this relay exists.
- Serves only `hardlystandard-web.hardly-standard-site.workers.dev`, as a noindexed preview (the noindex for static pages comes from `public/_headers`, since assets are served without running the Worker). `wrangler.jsonc` has no `routes`.
- The `hardlystandard-site` Worker serves hardlystandard.com again (custom domain in its `wrangler.jsonc` `routes`). It redirects this site's URLs (`/build`, `/apps*`, `/after-launch`) to its own pages and has its own copy of the spam filter. To put this site live again, add the `routes` block back here (`{ "pattern": "hardlystandard.com", "zone_id": "114d97346850345d4fa832bb31027037", "custom_domain": true }`), remove it from the other repo's `wrangler.jsonc`, and push that repo last.
- Cloud sessions can't run `wrangler deploy` (the proxy overwrites the assets-upload JWT). Push to `main` and check builds with the Cloudflare connector.

## Built in (don't redo)
- JSON-LD: Organization everywhere, WebSite (home), Service (/build), WebApplication per demo, SoftwareApplication per app, BreadcrumbList. No reviews, ratings, prices, or address.
- Every client-side demo has a server-rendered "About this demo" block (80 to 150 words, in `DEMOS`).
- robots.txt allows search and AI crawlers. Cloudflare Web Analytics beacon is in the page template (`ANALYTICS`), cookieless; the CSP allows it.
- Footer: "© 2026 Hardly Standard LLC · Privacy". `/privacy` describes the real inquiry flow; update it in the same commit if the form, providers, logging, or scripts change.

## Positioning
Custom software, full stop. Apps for the phone and the web, tools that follow your rules, shared trackers, and connections between services, for people, households, groups, and small teams. The apps we make (Endpaper, Awayfold, Summer's End) are first-class.

## Copy rules (strict)
- Never target businesses specifically, and stay away from sales-operations territory: no quoting, quote-to-order, pricing tiers, dealers, CRM, ERP, orders-to-invoices, "the selling side", or IT. This keeps the site clear of the owner's day job.
- No founder name, bio, personal name, street address, or phone number. The LLC name in the footer is the only identification.
- No published pricing. No client claims (there are none yet).
- No GPT-isms: no staccato fragment strings or punchline two-beats, no "X. Sorted.", no tidy three-beat taglines. A single label-style fragment is fine without a trailing period.
- "no one", never "nobody".
- Don't mention browser automation.
- The ongoing offer has no product name. The page is `/after-launch` ("After launch"), and the offer is described as "updates and fixes". Never write "software maintenance", "maintenance plan", "service agreement", "service contract", "managed services", or "IT support". `/software-maintenance` redirects to `/after-launch` through `public/_redirects`.
- Never say we host or run a client's software. It runs on accounts the client owns, and after launch we can keep the code we wrote updated and fixed for a monthly fee (no amounts). Describe it as new versions of that software (for new iOS and Android releases, changes in the apps it connects to, bug fixes, improvements), never as looking after phones, devices, accounts, or services, and don't package it as a named plan in page copy. The handoff alternative is the client looking after it themselves, with 90 days of bug-fix coverage.

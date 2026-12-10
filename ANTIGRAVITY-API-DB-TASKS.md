# Antigravity prompt: Aurex API + live DB go-live tasks

Paste everything below the line into Antigravity, opened on `D:\Aurex-Truck-Parts\truck-parts-api`.

---

You're working on the Aurex Truck Parts API (`truck-parts-api`, Fastify + MongoDB, deployed on Vercel) and its LIVE MongoDB Atlas database. The storefront repo is the parent folder (`D:\Aurex-Truck-Parts`). All code changes are finished and tested on localhost against a local DB. Your job is to release them safely and clean up the live data. Do not rewrite the features.

## Rules
- Do NOT commit or push either repo. The owner does that. Report when a step needs a deploy and wait.
- Never print secrets (MONGO_URI, Stripe/Transdirect keys, passwords).
- Every DB script below is a DRY RUN by default. Run the dry run, show me the output, and only add `--apply` after I say yes. Each script writes a JSON backup to the OS temp folder before writing. Keep those files.
- Order matters: API deploy → live DB scripts → storefront rebuild/deploy.

## 1. Review the API diff (read only)
Uncommitted, all intended:
- Transdirect live freight: `src/services/transdirectService.js`, `src/services/shippingService.js`, `src/controllers/shippingController.js`, `src/routes/shippingRoutes.js`, `src/controllers/orderController.js`, `src/models/Order.js`
- Heavy-freight guard: carts with PALLET_HEAVY or OVERSIZED_BULKY items, more than 40 kg, or anything 2.5 m or longer never fall back to the flat fee. Without a live quote they get 400 `FREIGHT_QUOTE_REQUIRED`. Express is null when no courier is faster than Standard (400 `EXPRESS_UNAVAILABLE`).
- Reviews need admin approval (`isApproved:false` on create/edit). Verified-buyer badge only when a delivered order contains that product. No fallback star ratings (`productController.js`, `reviewController.js`).
- AUREX10 is permanent: `src/services/couponService.js`, `couponController.js`, `promoController.js`, `orderController.js`. Never expires, no usage cap, 10%; admin can't switch it off or delete it; its DB record is created/restored on use.
- Delivery promises removed: "Ships in 24 hrs" is no longer a default lead time; neutral announcement/promise defaults (`SiteSetting.js`, `settingController.js`); no invented "1-2 / 2-5 Business Days" estimates.
- Earlier resilience work (keep as is): `src/config/redis.js`, `src/utils/cache.js`, `src/utils/circuitBreaker.js`, `src/services/jobQueue.js`, `src/models/IdempotencyKey.js`, `src/routes/internalRoutes.js`.
- New scripts: `scripts/reset-product-ratings.cjs`, `scripts/remove-delivery-claims.cjs`, `scripts/backfill-product-dimensions.cjs`.

Run `node -c` on every changed `.js`/`.cjs` file and report anything that fails. Flag a real bug if you see one, but don't refactor.

## 2. Vercel environment (API project): check, don't print values
Confirm these are set for Production:
- `MONGO_URI`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `TRANSDIRECT_API_KEY` (without it, every heavy/bulky cart is limited to Click & Collect)
- `TRANSDIRECT_SENDER_NAME`, `_COMPANY`, `_EMAIL`, `_PHONE`, `_ADDRESS`, `_SUBURB`, `_STATE`, `_POSTCODE`: 77 Capital Link Drive, Campbellfield VIC 3061
- `TRANSDIRECT_DEMO_MODE` must be unset or false in Production
- Optional: `REDIS_URL`, `STOREFRONT_DEPLOY_HOOK_URL`, `TRANSDIRECT_BASE_URL`

Tell me which are missing. In the Transdirect account itself the client must turn Demo mode off and set card nab_572303 as the default payment method. Remind me; you can't do it.

## 3. After the owner deploys the API: smoke test live (read-only calls)
Base: `https://truck-parts-api.vercel.app/api/v1`
1. `POST /shipping/quotes` with `{"items":[{"sku":"ATP-TP-04","quantity":1}],"receiver":{"suburb":"Melbourne","state":"VIC","postcode":"3000"}}` → `source: "transdirect"`, a Standard price, no `demo` courier.
2. Same with `ATP-ACC-02` × 2 and receiver `{"suburb":"Nowhere","state":"VIC","postcode":"9999"}` → `liveQuoteRequired: true`, no tiers.
3. `POST /coupons/validate` with `{"code":"AUREX10","cartSubtotal":100}` → success, 10%. This call also makes the live AUREX10 record permanent (end date 9999-12-31, no usage limit).
4. `GET /promos/active` → includes AUREX10.
Do NOT place real orders on live.

## 4. Live DB clean-up (dry run → show me → `--apply` after my OK)
Run from `truck-parts-api` with the production `MONGO_URI`:
1. `node scripts/reset-product-ratings.cjs`
   Deletes seeded product reviews (no `user`, not a homepage testimonial) and recomputes every product's rating/reviewCount from approved real reviews (0 if none). Expect: all products to 0 stars except any with real approved reviews. Homepage testimonials stay.
2. `node scripts/remove-delivery-claims.cjs`
   Expect, from a read-only scan of live data: "Ships in 24 hrs" lead on ~107 products; the "same day dispatch" keyword on ~102 products' `seo.keywords`; ATP-TP-01 description/desc; blog posts `tail-lifts-land-in-vic`, `stainless-hinges-paddle-latches`, `toolbox-door-hardware-refresh` and `adr-84-side-guards-lateral-protection`; site settings announcement/promise/FAQ. It must end with "No delivery promises left…". If it lists leftovers, show me before doing anything.
3. `node scripts/backfill-product-dimensions.cjs` (dry run only). Live dimensions already looked backfilled; just report how many it would change. Don't apply unless I ask.
4. Then clear the catalogue cache: redeploy the API, or wait for the cache TTL (Vercel edge `s-maxage=300`). Re-check that `GET /products/ATP-TP-01` shows `rating 0`, `reviews 0`, `lead ""` and no same-day text.

## 5. Then the storefront
Tell me when steps 3–4 are done. The owner then rebuilds and deploys the storefront (`npx vite build` prerenders 183 pages from the live API, so it must run after step 4). Afterwards, check that no page on aurextruckparts.com.au contains: "same-day", "same day dispatch", "Ships in 24", "order by 2pm", "$18 flat", "4-hour", "aggregateRating".

## 6. Report
Give me a short list: what passed, what's missing (env vars), the dry-run counts, what you applied, and the backup file paths.

## Not in scope: backlog to raise with me, don't build
- No Transdirect booking cancel and no Stripe refund in admin; Transdirect booking status isn't refreshed after booking.
- Tax invoices for sales of $1,000 or more need the buyer's identity or ABN; confirm the invoice/email template shows it.
- Product compliance badges ("Australian Standard Certified", "AS/NZS ISO 9001…", "NHVR & ADR compliant") need evidence from the client, or should be removed.
- Quote-response promises still on the site: "Fast Response Within 4 Hours" and "Engineering review in 4 hours".

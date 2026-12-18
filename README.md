# The Global Pixel

The Global Pixel is a speculative pixel investment and resale marketplace. It is not a platform for creating pictures; pixel trading currently uses demo credits only. The site is built as a static Next.js export for GitHub Pages at `https://santerirazin.github.io/theglobalpixel/`. The foundation migration creates all 1,000,000 coordinates in the initial open state; verified purchases update their ownership status.

## Run locally

Install Node.js 22 or newer (including npm), then run in the project folder:

```bash
npm install
npm run dev
```

In Windows PowerShell, if script execution blocks `npm.ps1`, use the Windows command shim instead:

```powershell
npm.cmd install
npm.cmd run dev
```

Open http://localhost:3000. `npm.cmd run build` generates the static site in `out/`.

## Publish on GitHub Pages

1. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the source.
2. Pushes to `main` build and deploy the site. The expected address is `https://santerirazin.github.io/theglobalpixel/`.

The deployment workflow can build without Supabase values, but account features stay disabled until they are added. To enable them, open **Settings → Secrets and variables → Actions → Variables** and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then run **Actions → Deploy to GitHub Pages → Run workflow**. These publishable values are embedded in the public website by design. Never add a Supabase service-role key.

GitHub Pages only serves static files; it cannot run Next.js middleware or API routes. Auth therefore uses a browser-side PKCE session and communicates directly with Supabase. Row Level Security remains the database access boundary.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` for local work and replace both placeholders with the project's URL and publishable key.
3. In the Supabase Dashboard, open **SQL Editor**, paste and run `supabase/migrations/20261216010000_marketplace_foundation.sql`. It creates the tables and Row Level Security policies, then seeds the full 1000 × 1000 universe as available pixels.
4. In **Authentication → URL Configuration**, set the Site URL to `https://santerirazin.github.io/theglobalpixel/` and allow both `https://santerirazin.github.io/theglobalpixel/auth/callback/` and `http://localhost:3000/auth/callback/`.
5. Run `supabase/migrations/20261217010000_demo_marketplace.sql` to enable Phase 4 trading. It sets a demo price of $1 per open pixel, grants each account $100 in test credits once, and installs atomic purchase/list/cancel functions.
6. Run `supabase/migrations/20261217020000_portfolio_map_settings.sql` for saved pixel colors, owner-only settings, privacy-safe market views, portfolio analytics, account deletion, and map queries. This migration must follow the first two migrations.
7. Run `supabase/migrations/20261217030000_market_analytics.sql` for actual-sale aggregation used by historical analytics. This migration adds read-only functions and does not change or delete existing data.
8. Run `supabase/migrations/20261217040000_bulk_pixel_purchases.sql` to enable atomic purchases of multiple selected pixels.
9. Run `supabase/migrations/20261217050000_pixel_bundles.sql` to enable adjacent rectangular bundle listings sold at one total price.
10. Add the public URL and publishable key as GitHub Actions variables as described above, then redeploy. After running the latest migrations, use **Actions → Deploy to GitHub Pages → Run workflow** to publish.

Demo values are configurable in the Supabase SQL Editor after migration: update the `primary_pixel_price_cents` and `initial_demo_credit_cents` rows in `public.settings`. No real money is accepted.

The migrations limit public data views to usernames, pixel details, asking prices, and non-identifying trade history. Account UUIDs and wallet data stay behind row-level policies. Ownership, wallet balances, listings, pixel colors, and transaction history have no client write policies; changes go through authenticated PostgreSQL functions. Each purchase, balance change, ownership transfer, fee, and history record is processed in one database transaction.

## Current scope

- Responsive financial-market interface with Inter typography, centralized theme tokens, desktop workspace navigation, and compact mobile navigation.
- Homepage with collection count, live lowest asking price, map preview, and direct links to portfolio and map.
- Interactive 1000 × 1000 Canvas map at `/explore`, with zoom, pan, touch/pointer support, coordinate selection, and permanent row-major pixel IDs.
- All one million coordinates are seeded as available. The map shows current status for selected pixels and links into the marketplace.
- Supabase browser client with PKCE authentication for static hosting.
- Email sign-up, sign-in, sign-out, password recovery, account callback, and editable username/avatar profile.
- PostgreSQL schema, public pixel seed, auth profile/wallet trigger, indexes, constraints and RLS policies in `supabase/migrations`.
- Market activity and availability are explicitly shown as unavailable until verified backend data exists.
- Marketplace at `/marketplace` with one-time demo credits, open-pixel purchases, member listings, listing cancellation, secondary-market buys and verified transaction history.
- Integer-cent accounting, atomic PostgreSQL trade functions, idempotency keys and a 3% secondary-sale fee. Demo-only configuration starts at $1 per open pixel and $100 test credits per account.
- Portfolio at `/portfolio` with owned pixels, total historical purchase cost, active listings, demo balance, purchase chart, and ownership history. Collection estimates remain unavailable without reliable market data.
- `/markets` order book with listing search, price/date sorting, actual asking prices, and a separate verified sales feed.
- `/analytics` with timeframe-specific historical sale averages, actual trade counts and volume, and executed-sale price distribution. Empty history produces an explicit no-data state; values come only from completed trades.
- Verified activity at `/activity` with real trade count, volume, average sale, latest sale, and active listings.
- Canvas tools with viewport-limited data reads, saved owner colors, HEX/RGB/preset color editing, shift-click and rectangular selection, ID/coordinate navigation, pinch zoom, active listing filters, and a mobile details sheet.
- `/settings` for verified email changes, password updates, session controls, theme, notification preference, Remember me, profile data, and confirmed account deletion.
- `/about`, `/help`, a first-registration tutorial, and separate policy pages. The notification choice is stored as a preference; an email notification sender is not implemented.
- PostgreSQL regression checks in `supabase/tests/marketplace_phase6.test.sql`; follow the manual concurrency and device checklist in `supabase/tests/PHASE6_QA.md`.

The app's account, map-color, trading, and analytics features become active after you create a Supabase project, run all six migrations in order, and provide its public keys. The SQL regression suite and live database behavior require the Supabase CLI or a configured Supabase project. This setup has not been independently security reviewed.

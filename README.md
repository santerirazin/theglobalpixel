# The Global Pixel

The Global Pixel is a digital ownership marketplace. The site is built as a static Next.js export for GitHub Pages at `https://santerirazin.github.io/theglobalpixel/`. The foundation migration creates all 1,000,000 coordinates in the initial open state; verified purchases update their ownership status.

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
5. Run `supabase/migrations/20261217010000_demo_marketplace.sql` in the SQL Editor to enable Phase 4 trading. It sets an initial demo price of $1 per open pixel, grants each account $100 in test credits once, and installs atomic purchase/list/cancel functions. To use different demo values, edit `primary_pixel_price_cents` or `initial_demo_credit_cents` in the `settings` table from the Supabase SQL Editor after running the migration.
6. Add the public URL and publishable key as GitHub Actions variables as described above, then redeploy.

The migrations intentionally give users read access to public market data and their own wallet, and only allow users to update their own username and avatar URL. Ownership, wallet balances, listings and transaction history have no client write policies; all changes go through authenticated PostgreSQL functions in the Phase 4 migration. The functions process each purchase, balance change, ownership transfer, fee and history record in one database transaction.

## Current scope

- Responsive dark interface with Inter typography and shared design tokens.
- Homepage with marketplace navigation, universe preview, product introduction, and links to current marketplace inventory and verified activity.
- Interactive 1000 × 1000 Canvas map at `/explore`, with zoom, pan, touch/pointer support, coordinate selection, and permanent row-major pixel IDs.
- All one million coordinates are seeded as available. The map shows current status for selected pixels and links into the marketplace.
- Supabase browser client with PKCE authentication for static hosting.
- Email sign-up, sign-in, sign-out, password recovery, account callback, and editable username/avatar profile.
- PostgreSQL schema, public pixel seed, auth profile/wallet trigger, indexes, constraints and RLS policies in `supabase/migrations`.
- Market activity and availability are explicitly shown as unavailable until verified backend data exists.
- Marketplace at `/marketplace` with one-time demo credits, open-pixel purchases, member listings, listing cancellation, secondary-market buys and verified transaction history.
- Integer-cent accounting, atomic PostgreSQL trade functions, idempotency keys and a 3% secondary-sale fee. Demo-only configuration starts at $1 per open pixel and $100 test credits per account.

The database schema and auth flows become active after you create a Supabase project, run both migrations, and supply its public keys. The live marketplace cannot trade until the Phase 4 migration has been run in Supabase. This setup has not been independently security reviewed.

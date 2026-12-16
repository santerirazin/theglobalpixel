# The Global Pixel

The Global Pixel is a digital ownership marketplace. The site is built as a static Next.js export for GitHub Pages at `https://santerirazin.github.io/theglobalpixel/`. All 1,000,000 coordinates are available in the database migration.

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
5. Add the public URL and publishable key as GitHub Actions variables as described above, then redeploy.

The migration intentionally gives users read access to public market data and their own wallet, and only allows users to update their own username and avatar URL. Ownership, wallet balances, listings and transaction history have no client write policies. Atomic trading functions are Phase 4.

## Current scope

- Responsive dark interface with Inter typography and shared design tokens.
- Homepage with marketplace navigation, universe preview, market overview, transaction empty state, and product introduction.
- Interactive 1000 × 1000 Canvas map at `/explore`, with zoom, pan, touch/pointer support, coordinate selection, and permanent row-major pixel IDs.
- All one million coordinates are seeded as available; prices and purchase execution await Phase 4 trading operations.
- Supabase browser client with PKCE authentication for static hosting.
- Email sign-up, sign-in, sign-out, password recovery, account callback, and editable username/avatar profile.
- PostgreSQL schema, public pixel seed, auth profile/wallet trigger, indexes, constraints and RLS policies in `supabase/migrations`.
- Market activity and availability are explicitly shown as unavailable until verified backend data exists.
- Trading, listings, demo credits and completed-sale analytics are planned for later phases.

The database schema and auth flows are ready to connect, but become active only after you create a Supabase project, run the migration, and supply its public keys. This setup has not been independently security reviewed.

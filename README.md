# The Global Pixel

The Global Pixel is a digital ownership marketplace. The current implementation covers the foundation, the Phase 2 interactive Canvas map, and the Phase 3 Supabase foundation. All 1,000,000 coordinates are available in the seed migration.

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

Open http://localhost:3000. Use `npm.cmd run build` to create a production build and `npm.cmd start` to serve it in Windows PowerShell.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and replace both placeholders with the project's URL and publishable key. These are the only application environment variables required. Never add a service-role key to this app.
3. In the Supabase Dashboard, open **SQL Editor**, paste and run `supabase/migrations/20261216010000_marketplace_foundation.sql`. It creates the tables and Row Level Security policies, then seeds the full 1000 × 1000 universe as available pixels.
4. In **Authentication → URL Configuration**, set the local Site URL to `http://localhost:3000` and allow `http://localhost:3000/auth/callback`. Add your production domain there when deploying.
5. Stop and restart the Next.js dev server so it reads `.env.local`.

The migration intentionally gives users read access to public market data and their own wallet, and only allows users to update their own username and avatar URL. Ownership, wallet balances, listings and transaction history have no client write policies. Atomic trading functions are Phase 4.

## Current scope

- Responsive dark interface with Inter typography and shared design tokens.
- Homepage with marketplace navigation, universe preview, market overview, transaction empty state, and product introduction.
- Interactive 1000 × 1000 Canvas map at `/explore`, with zoom, pan, touch/pointer support, coordinate selection, and permanent row-major pixel IDs.
- All one million coordinates are seeded as available; prices and purchase execution await Phase 4 trading operations.
- Supabase browser/server clients with cookie-based sessions and refresh middleware for Next.js 15.
- Email sign-up, sign-in, sign-out, password recovery, account callback, and editable username/avatar profile.
- PostgreSQL schema, public pixel seed, auth profile/wallet trigger, indexes, constraints and RLS policies in `supabase/migrations`.
- Market activity and availability are explicitly shown as unavailable until verified backend data exists.
- Trading, listings, demo credits and completed-sale analytics are planned for later phases.

The database schema and auth flows are ready to connect, but become active only after you create a Supabase project, run the migration, and supply its public keys. This setup has not been independently security reviewed.

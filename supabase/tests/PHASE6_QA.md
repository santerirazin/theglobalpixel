# Phase 6 QA checklist

## Automated database regression

Run against a disposable Supabase local stack after applying all four migrations in timestamp order:

```powershell
supabase start
supabase db reset
supabase test db
```

The `marketplace_phase6.test.sql` test runs inside a transaction and rolls back its fixture data. It covers access grants, identity privacy, demo credit claiming, purchase/list/trade flows, fee calculation, cancellation, self-purchase rejection, insufficient balance, and atomic ownership changes.

## Analytics checks

- Apply `20261217030000_market_analytics.sql` after the portfolio/map migration.
- With zero sales, `/analytics` must show “Not enough historical trading data yet.” and no fabricated chart points.
- Complete several demo purchases with known timestamps and prices. Each timeframe must count only trades whose `created_at` falls in its range; bucket average is the arithmetic mean of `trades.price_cents`; volume is their sum.
- Confirm the price distribution sum equals the completed-trade count and volume for its timeframe. Active listings must never appear in executed-sale statistics.
- Confirm the Markets page labels asking prices as active offers and reports completed sales separately.

## Manual checks requiring a configured Supabase project

- Register, verify email, sign in, reset password, and sign out. Confirm the callback returns to the GitHub Pages base path.
- Purchase one open pixel. Confirm the balance decreases once, ownership updates, and refresh does not duplicate the purchase.
- List an owned pixel, buy it from a second account, and confirm the seller receives the net amount after the 3% fee.
- Have two separate sessions buy the same active listing at nearly the same time. Exactly one purchase should succeed; the other should receive an already-sold/changed-listing response. Confirm there is one trade and one debit.
- Check public views and map details while signed out. They must not return account UUIDs, wallet balances, or private account settings.
- Update profile, verified email, password, theme, notification preference, and Remember me. Test account deletion with a disposable account.
- Select pixels you own, change color with picker/HEX/RGB/presets, apply to several at once, reload the page, and confirm the same colors appear in another signed-out session. Attempt bulk recoloring with one unowned pixel and confirm the RPC rejects the whole operation without partial updates.

## Browser and device checks

- Desktop: map pan, wheel zoom, pixel search, selection, filters, saved color, listing links, light/dark theme, and tutorial completion.
- Mobile Safari: pinch zoom, one-finger pan, selection panel, responsive navigation, settings forms, and policy links.
- Keyboard: tab order, visible focus, buttons, dialogs, selects, and reduced-motion preference.

The database and real-device checks require Supabase/iPhone access and were not run in this workspace.

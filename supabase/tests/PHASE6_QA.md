# Phase 6 QA checklist

## Automated database regression

Run against a disposable Supabase local stack after applying all three migrations in timestamp order:

```powershell
supabase start
supabase db reset
supabase test db
```

The `marketplace_phase6.test.sql` test runs inside a transaction and rolls back its fixture data. It covers access grants, identity privacy, demo credit claiming, purchase/list/trade flows, fee calculation, cancellation, self-purchase rejection, insufficient balance, and atomic ownership changes.

## Manual checks requiring a configured Supabase project

- Register, verify email, sign in, reset password, and sign out. Confirm the callback returns to the GitHub Pages base path.
- Purchase one open pixel. Confirm the balance decreases once, ownership updates, and refresh does not duplicate the purchase.
- List an owned pixel, buy it from a second account, and confirm the seller receives the net amount after the 3% fee.
- Have two separate sessions buy the same active listing at nearly the same time. Exactly one purchase should succeed; the other should receive an already-sold/changed-listing response. Confirm there is one trade and one debit.
- Check public views and map details while signed out. They must not return account UUIDs, wallet balances, or private account settings.
- Update profile, verified email, password, theme, notification preference, and Remember me. Test account deletion with a disposable account.

## Browser and device checks

- Desktop: map pan, wheel zoom, pixel search, selection, filters, saved color, listing links, light/dark theme, and tutorial completion.
- Mobile Safari: pinch zoom, one-finger pan, selection panel, responsive navigation, settings forms, and policy links.
- Keyboard: tab order, visible focus, buttons, dialogs, selects, and reduced-motion preference.

The database and real-device checks require Supabase/iPhone access and were not run in this workspace.

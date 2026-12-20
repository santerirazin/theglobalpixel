# GLOBAL CARD WALL

The root page presents a 100 × 100 wall with permanent card numbers. Use the wheel or pinch to zoom, drag to pan, and select a card to customize it. The controls also support keyboard navigation when the wall has focus. Leaderboard entries animate the camera to the selected card.

The local demo starts with 10,000 demo credits. One credit represents $0.01 for display purposes only. A card costs at least 199 credits. A browser can purchase one card, then edit its image and details without changing the original spend. The image is required. Names, links, information and country are optional.

## Prototype limitations

Card content, purchase records and the balance are stored in the browser's local database. They persist across refreshes in that browser. Clearing site data removes them. Other browsers and devices do not see these cards, and the leaderboard currently reflects only the locally purchased card.

There is no shared wall service, cross-device ownership, shared leaderboard or moderation service in this prototype. It is not ready for a public multi-visitor launch. Demo credits have no cash value. No real payment flow is included.

The migration `20261220020000_global_card_wall_data.sql` defines a separate database data model for wallets, cards and purchases. It includes a purchase debit and record in the same database transaction. The current frontend does not use this schema. Applying the migration alone will not enable shared purchases or editing across visitors.

## Run locally

Install dependencies with `npm.cmd install`, then run `npm.cmd run dev` in the project folder. Open the local address printed by the development server. Run `npm.cmd run build` for the production build and automated checks.

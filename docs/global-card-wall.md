# GLOBAL CARD WALL

The wall contains 10,000 numbered cards in a 100 × 100 grid. Drag to pan, use the wheel or pinch to zoom, or search for a card number. The wall also supports arrow keys, +, − and Enter when focused.

Select an available card and choose Buy card. Add a required image and optional name, country, information and links. The prototype displays a simulated $5.00 purchase and a simulated $1.00 fee for each confirmed, saved edit. A browser can hold multiple distinct cards; each number can be purchased once in that browser's local data. No real payment is processed.

About includes an optional sample preview. Sample cards are illustrative and are never saved as purchases.

## Prototype storage

Cards and records are saved in the current browser's local database. They persist across refreshes on that device but do not appear on other devices. Clearing site data removes them. The frontend does not currently use the separate database migration for shared cards. A shared service is needed before visitors can see each other's purchases.

## Run locally

Install dependencies with `npm.cmd install`, then run `npm.cmd run dev` in the project folder. Open the local address printed by the development server.

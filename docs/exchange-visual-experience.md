# Exchange interface and product tour

## Included

- Dark-only design tokens with locally bundled IBM Plex Sans, Inter and IBM Plex Mono.
- Consistent navigation, a dedicated Trade page, actual completed-sale candles, listing depth, 24-hour metrics and fixed-price buy/sell links to the existing marketplace.
- Marketplace coordinate and price filters, listing details with saved pixel color, recent matching sales and a map link.
- A five-screen smartphone tour with a metallic frame, side buttons, Dynamic Island and app screen previews. The tour follows desktop scrolling and supports direct screen selection on touch and keyboard.
- The map preview requests the first 12 × 12 coordinates from the existing map data endpoint. The portfolio preview uses account data when available.
- Shared section reveals, card hover elevation, page and screen transitions, chart timeframe fades, dialog transitions and pointer-driven device perspective. Reduced-motion preferences disable decorative motion.

## Data and scope

The terminal uses the latest 100 active listings for its displayed depth. Buy orders are unsupported. The 24-hour change requires an executed price at or before the 24-hour cutoff. Existing completed-sale data supplies chart candles. Empty and unavailable states are shown when data is missing. All trades use demo credits.

The phone is a responsive CSS device illustration inspired by the iPhone 17 Pro. It is not a photograph or a pixel-perfect device model. Preview screens share application data and design tokens, with compact layouts.

## Verification

- Production build, TypeScript, ESLint and existing candle unit tests.
- Browser checks at desktop and 390px mobile widths for the overview, product tour, trade, marketplace, asset explorer and analytics.
- Live account flows, purchases, sales, listing details with live data and physical iPhone Safari require a configured test environment and were not exercised.

## Design references

- https://www.kraken.com/pro
- https://www.coinbase.com/advanced-trade
- https://www.binance.com/en/trade/BTC_USDT
- https://www.bitstamp.net/
- https://tradingview.github.io/lightweight-charts/
# TGP charts
The chart engine uses completed rows from `public_market_activity`. Prices and volume are stored in cents. Volume is the sum of sale prices in USD. Listings never contribute to candles.

## Intervals and data
Intervals use UTC boundaries. Weeks start on Monday and months follow the UTC calendar. Open and close use chronological transaction order, with the transaction ID breaking timestamp ties. Empty intervals are omitted. ALL selects an interval automatically based on the available time span.

The chart loads up to 10,000 recent transactions initially. Earlier pages can be loaded on demand. While history is incomplete, the chart labels it and suppresses 24-hour summary statistics. The shared cache checks for new completed transactions every minute while a chart is visible. The account chart shows the latest 20 recorded purchases.

## Interaction
Choose a candle interval or chart type, enable indicators, and adjust their parameters in the toolbar. Drag horizontally to pan, drag the price axis to scale, or use the zoom buttons. Ctrl/Command plus scroll zooms around the pointer. Touch users can pan and pinch. Reset restores the default view. Expanded mode closes with Escape.

## Verification
Run `npm test` with Node 22 or later, then `npm run lint` and `npm run build`. The tests cover aggregation, UTC boundaries, ordering, scales, viewport limits, indicators and a 100,000-transaction dataset.

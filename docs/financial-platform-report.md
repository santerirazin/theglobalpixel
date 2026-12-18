# Financial platform redesign

## Completed

- Replaced the illustrated homepage with a market overview, executed-price terminal, recent transaction table and portfolio access.
- Added a shared dark-only visual system, responsive navigation and financial typography. Removed theme controls and the previous decorative device and map marketing illustrations.
- Added a Lightweight Charts candlestick terminal with a volume pane, crosshair, OHLC tooltip and supported timeframes. The same terminal is used on the homepage, analytics and account purchase history.
- Added analytics for completed volume, trade counts, price distribution and active asking prices. Listings include search, price filtering, availability filtering, sorting, dates and purchase actions.
- Kept the asset explorer, ownership records and color editor. The map uses restrained status colors while individual details retain saved colors.
- Added risk and fee explanations. All trading remains a demo using credits with no cash value.

## Data and limits

Candles use completed public transactions in chronological order. Open and close are the first and last executed prices in each interval, high and low are the extrema, and volume is the sum of executed prices. Empty intervals are omitted. An unchanged candle uses neutral volume coloring. Asking prices are never used as executed prices.

The client reads at most 20,000 completed trades. Larger histories or incomplete reads show an unavailable state. A server-side aggregation endpoint would be needed for larger markets. Average active asks are also unavailable when the complete listing set cannot be read. Account purchase history is limited to the latest 20 purchases. Portfolio value is unavailable without a reliable valuation method.

Real-money payments, settlement and payouts are not implemented. Introducing them requires appropriate legal and regulatory review in the jurisdictions served.

## Verification

- Production build, TypeScript and ESLint checks.
- Node unit tests cover OHLC order, volume, equal timestamps and missing intervals using synthetic test fixtures.
- Browser checks cover desktop and 390px mobile navigation, empty states and a local synthetic chart fixture with crosshair and tooltip.
- Live purchases, sales, account flows and the database regression suite were not exercised without a configured test database and accounts. Physical iPhone Safari was not tested.

## References

- https://www.kraken.com/
- https://www.kraken.com/pro
- https://tradingview.github.io/lightweight-charts/

export type MarketTrade = { id: string; pixel_id: number; created_at: string; price_cents: number };
export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number; count: number };
export const intervals = [
  { label: "1H", duration: 3600, bucket: 300 },
  { label: "4H", duration: 14400, bucket: 900 },
  { label: "1D", duration: 86400, bucket: 3600 },
  { label: "1W", duration: 604800, bucket: 86400 },
  { label: "1M", duration: 2592000, bucket: 86400 },
  { label: "1Y", duration: 31536000, bucket: 2592000 },
  { label: "ALL", duration: Infinity, bucket: 2592000 },
] as const;

// Each observation is a completed transaction. Empty intervals are omitted.
export function aggregateCandles(trades: MarketTrade[], bucket: number, since = 0): Candle[] {
  const sorted = trades.filter(t => Number.isFinite(t.price_cents) && t.price_cents >= 0 && Date.parse(t.created_at) >= since)
    .sort((a,b) => Date.parse(a.created_at)-Date.parse(b.created_at) || a.id.localeCompare(b.id));
  const result: Candle[] = [];
  for (const trade of sorted) {
    const time = Math.floor(Date.parse(trade.created_at)/1000/bucket)*bucket;
    const price = trade.price_cents/100;
    const last = result.at(-1);
    if (last?.time === time) {
      last.high = Math.max(last.high,price); last.low = Math.min(last.low,price);
      last.close = price; last.volume = (Math.round(last.volume*100)+trade.price_cents)/100; last.count++;
    } else result.push({ time, open:price, high:price, low:price, close:price, volume:price, count:1 });
  }
  return result;
}

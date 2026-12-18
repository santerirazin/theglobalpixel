export type Trade = { id: string; pixel_id: number; created_at: string; price_cents: number };
export type Interval = "1m" | "5m" | "15m" | "30m" | "1H" | "4H" | "1D" | "1W" | "1M" | "ALL";
export type Candle = { time: number; end: number; open: number; high: number; low: number; close: number; volume: number; count: number };
export const intervals: Interval[] = ["1m","5m","15m","30m","1H","4H","1D","1W","1M","ALL"];
const seconds: Partial<Record<Interval, number>> = {"1m":60,"5m":300,"15m":900,"30m":1800,"1H":3600,"4H":14400,"1D":86400,"1W":604800};
export function bucket(time: number, interval: Interval): [number, number] {
  if (interval === "ALL") return [time, time + 1];
  if (interval === "1M") {
    const d = new Date(time * 1000);
    return [Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)/1000, Date.UTC(d.getUTCFullYear(), d.getUTCMonth()+1, 1)/1000];
  }
  const step = seconds[interval]!;
  const origin = interval === "1W" ? 345600 : 0;
  const start = Math.floor((time-origin)/step)*step+origin;
  return [start, start+step];
}
export function orderedTrades(trades: readonly Trade[]): Trade[] {
  return trades.filter(t => Number.isSafeInteger(t.price_cents) && t.price_cents > 0 && Number.isFinite(Date.parse(t.created_at)))
    .map(t=>({trade:t,ms:Date.parse(t.created_at),fraction:(t.created_at.match(/\.(\d+)(?:Z|[+-]\d\d(?::?\d\d)?)$/)?.[1]??"").padEnd(9,"0").slice(3,9)}))
    .sort((a,b) => a.ms-b.ms || (a.fraction < b.fraction ? -1 : a.fraction > b.fraction ? 1 : 0) || (a.trade.id < b.trade.id ? -1 : a.trade.id > b.trade.id ? 1 : 0))
    .map(t=>t.trade);
}
export function aggregateTrades(trades: readonly Trade[], interval: Interval): Candle[] {
  const sorted = orderedTrades(trades);
  const out: Candle[] = [];
  if (interval === "ALL" && sorted.length) {
    const span = (Date.parse(sorted[sorted.length-1].created_at)-Date.parse(sorted[0].created_at))/1000;
    const automatic: Interval = span <= 86400 ? "5m" : span <= 604800 ? "1H" : span <= 15552000 ? "1D" : span <= 63072000 ? "1W" : "1M";
    return aggregateTrades(sorted, automatic);
  }
  for (const t of sorted) {
    const [time,end] = bucket(Math.floor(Date.parse(t.created_at)/1000), interval);
    const last = out[out.length-1], p = t.price_cents;
    if (last && last.time === time) {
      last.high = Math.max(last.high,p); last.low = Math.min(last.low,p); last.close = p; last.volume += p; last.count++;
    } else out.push({time,end,open:p,high:p,low:p,close:p,volume:p,count:1});
  }
  return out;
}
export function marketStats(trades: readonly Trade[], now = Date.now()) {
  const sorted = orderedTrades(trades), cutoff = now-86400000;
  const recent = sorted.filter(t => Date.parse(t.created_at) >= cutoff && Date.parse(t.created_at) <= now);
  let high: number | null = null, low: number | null = null, volume = 0;
  for (const t of recent) { high = Math.max(high ?? 0,t.price_cents); low = Math.min(low ?? Infinity,t.price_cents); volume += t.price_cents; }
  let previous: number | null = null;
  for (const t of sorted) { if (Date.parse(t.created_at) <= cutoff) previous = t.price_cents; else break; }
  return {latest: sorted[sorted.length-1]?.price_cents ?? null, previous:recent.length?previous:null, high, low, volume, count: recent.length, total:sorted.length};
}
export const usd = (cents: number) => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2}).format(cents/100);
export const utcLabel = (time: number, short = false) => new Intl.DateTimeFormat("en-US", short
  ? {timeZone:"UTC",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}
  : {timeZone:"UTC",month:"short",day:"numeric",year:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(time*1000));

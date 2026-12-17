"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

type Period = "24H" | "7D" | "30D" | "90D" | "1Y" | "ALL";
type Point = { period: string; average_price_cents: number; trade_count: number; volume_cents: number };
type Bin = { bucket: number; lowest_price_cents: number; highest_price_cents: number; trade_count: number; volume_cents: number };
type Summary = { completed_trades: number; total_volume_cents: number; average_sale_cents: number | null; latest_sale_cents: number | null; active_listings: number; lowest_asking_cents: number | null };
const periods: { value: Period; range: number | null; bucket: string }[] = [
  { value: "24H", range: 24 * 60 * 60 * 1000, bucket: "hour" }, { value: "7D", range: 7 * 86400000, bucket: "day" },
  { value: "30D", range: 30 * 86400000, bucket: "day" }, { value: "90D", range: 90 * 86400000, bucket: "week" },
  { value: "1Y", range: 365 * 86400000, bucket: "month" }, { value: "ALL", range: null, bucket: "month" },
];
const usd = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>("30D");
  const [rows, setRows] = useState<Point[]>([]);
  const [bins, setBins] = useState<Bin[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [latestAt, setLatestAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true); setError("");
      if (!isSupabaseConfigured()) { setError("Connect Supabase and apply the market analytics migration to view verified analytics."); setLoading(false); return; }
      const selected = periods.find((item) => item.value === period)!;
      const since = selected.range ? new Date(Date.now() - selected.range).toISOString() : null;
      const supabase = createClient();
      const [chartResult, distributionResult, summaryResult, latestResult] = await Promise.all([
        supabase.rpc("get_market_analytics", { p_since: since, p_bucket: selected.bucket }),
        supabase.rpc("get_market_price_distribution", { p_since: since }),
        supabase.rpc("market_summary"),
        supabase.from("public_market_activity").select("created_at").order("created_at", { ascending: false }).limit(1),
      ]);
      if (!active) return;
      const problem = chartResult.error ?? distributionResult.error ?? summaryResult.error ?? latestResult.error;
      if (problem) setError(problem.message);
      else { setRows(chartResult.data ?? []); setBins(distributionResult.data ?? []); setSummary(summaryResult.data?.[0] ?? null); setLatestAt(latestResult.data?.[0]?.created_at ?? null); }
      setLoading(false);
    }
    void load(); return () => { active = false; };
  }, [period]);

  const values = useMemo(() => rows.map((row) => Number(row.average_price_cents)), [rows]);
  const chart = useMemo(() => {
    const w = 900, h = 300, pad = 32;
    if (!values.length) return { points: "", dots: [] as { x: number; y: number; row: Point }[], guides: [] as number[] };
    const low = Math.min(...values), high = Math.max(...values), span = high - low || Math.max(high * .05, 100);
    const dots = rows.map((row, index) => ({ x: pad + index * (w - pad * 2) / Math.max(1, rows.length - 1), y: h - pad - (values[index] - low) / span * (h - pad * 2), row }));
    return { points: dots.map(({ x, y }) => `${x},${y}`).join(" "), dots, guides: [0, 1, 2, 3].map((n) => low + span * n / 3) };
  }, [rows, values]);
  const change = values.length >= 2 && values[0] > 0 ? (values.at(-1)! - values[0]) / values[0] * 100 : null;
  const noData = !loading && rows.length === 0;

  return <main className="analytics-workspace"><div className="page-heading"><div><div className="section-label">VERIFIED TRADE DATA <span className="label-rule" /></div><h1>Analytics</h1><p>Historical prices, volume, and trade counts calculated from completed transactions.</p></div><div className="analytics-currency">USD · executed sales</div></div>
    {error && <p className="market-notice error" role="alert">{error}</p>}
    <div className="analytics-kpis"><article><span>Average executed sale · selected period</span><strong className="financial-data">{values.length ? usd(Math.round(values.at(-1)!)) : "—"}</strong><small>Last available bucket average</small></article><article><span>Latest executed sale</span><strong className="financial-data">{summary?.latest_sale_cents == null ? "—" : usd(summary.latest_sale_cents)}</strong><small>{latestAt ? new Date(latestAt).toLocaleString("en-US") : "No recorded sale"}</small></article><article><span>Price change · period</span><strong className="financial-data">{change === null ? "—" : `${change > 0 ? "+" : ""}${change.toFixed(2)}%`}</strong><small>{change === null ? "Requires two periods with recorded sales" : "First bucket average to latest bucket average"}</small></article><article><span>Completed trades · all time</span><strong className="financial-data">{summary?.completed_trades ?? 0}</strong><small>Verified transactions only</small></article></div>
    <section className="analytics-panel"><header className="analytics-panel-heading"><div><h2>Average executed sale price</h2><p>Actual trades grouped by transaction timestamp. Active listings are excluded.</p></div><div className="timeframe-tabs" role="group" aria-label="Chart timeframe">{periods.map((option) => <button key={option.value} className={period === option.value ? "active" : ""} aria-pressed={period === option.value} onClick={() => setPeriod(option.value)}>{option.value}</button>)}</div></header>
      {loading ? <div className="analytics-empty">Loading verified history…</div> : noData ? <div className="analytics-empty"><strong>Not enough historical trading data yet.</strong><span>Charts appear after completed pixel sales are recorded.</span></div> : <div className="chart-container"><div className="chart-y-labels">{chart.guides.slice().reverse().map((value, index) => <span key={index}>{usd(Math.round(value))}</span>)}</div><svg className="price-chart" viewBox="0 0 900 300" role="img" aria-label={`Historical average pixel sale price for ${period}`} preserveAspectRatio="none"><defs><linearGradient id="priceFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--chart-line)" stopOpacity=".23"/><stop offset="100%" stopColor="var(--chart-line)" stopOpacity="0"/></linearGradient></defs>{[0,1,2,3].map((line) => <line key={line} x1="32" x2="868" y1={32 + line * 78} y2={32 + line * 78} className="chart-gridline"/>)}<polygon points={`32,270 ${chart.points} 868,270`} fill="url(#priceFill)"/><polyline points={chart.points} className="chart-line" fill="none" vectorEffect="non-scaling-stroke"/>{chart.dots.map(({ x, y, row }) => <circle key={row.period} cx={x} cy={y} r="4" className="chart-point"><title>{new Date(row.period).toLocaleString("en-US")} · Average {usd(Math.round(row.average_price_cents))} · {row.trade_count} sales · Volume {usd(row.volume_cents)}</title></circle>)}</svg><div className="chart-x-labels">{rows.length > 1 ? <><span>{new Date(rows[0].period).toLocaleDateString("en-US")}</span><span>{new Date(rows.at(-1)!.period).toLocaleDateString("en-US")}</span></> : rows.length === 1 ? <span>{new Date(rows[0].period).toLocaleString("en-US")}</span> : null}</div></div>}
    </section>
    <div className="analytics-lower-grid"><section className="analytics-panel"><header className="analytics-panel-heading"><div><h2>Sales activity</h2><p>Completed transaction count and volume by period.</p></div></header>{noData ? <div className="analytics-empty compact">Not enough historical trading data yet.</div> : <div className="activity-bars">{rows.map((row) => <div className="activity-bar-item" key={row.period} title={`${new Date(row.period).toLocaleString("en-US")} · ${row.trade_count} trades · ${usd(row.volume_cents)}`}><span style={{ height: `${Math.max(4, row.trade_count / Math.max(...rows.map((entry) => entry.trade_count)) * 100)}%` }} /><small>{new Date(row.period).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small></div>)}</div>}</section>
      <section className="analytics-panel"><header className="analytics-panel-heading"><div><h2>Executed sale price distribution</h2><p>Ten equal-width price ranges based on actual sales.</p></div></header>{noData ? <div className="analytics-empty compact">Not enough historical trading data yet.</div> : <div className="distribution-list">{bins.map((bin) => <div className="distribution-row" key={bin.bucket}><span>{bin.lowest_price_cents === bin.highest_price_cents ? usd(bin.lowest_price_cents) : `${usd(bin.lowest_price_cents)}–${usd(bin.highest_price_cents)}`}</span><i><b style={{ width: `${bin.trade_count / Math.max(...bins.map((entry) => entry.trade_count)) * 100}%` }} /></i><strong>{bin.trade_count}</strong></div>)}</div>}</section></div>
    <p className="analytics-methodology">Methodology: averages are arithmetic means of completed trade prices in each displayed time bucket; trading volume is the sum of those same transaction prices; trade counts exclude cancelled listings because listings are not transactions. Price change compares the first and last bucket averages when both exist. Active asks are reported separately on the Markets page. These statistics are historical descriptions, not an estimate of current value or guaranteed proceeds.</p>
  </main>;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { TrendBadge } from "@/components/charts/TrendBadge";

type Row = { period: string; average_price_cents: number; trade_count: number };
const options = [
  { label: "24H", hours: 24, bucket: "hour" }, { label: "7D", hours: 168, bucket: "day" },
  { label: "30D", hours: 720, bucket: "day" }, { label: "90D", hours: 2160, bucket: "week" },
  { label: "1Y", hours: 8760, bucket: "month" }, { label: "ALL", hours: null, bucket: "month" },
] as const;
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n / 100);
const dateLabel = (t: string, short: boolean) => new Date(t).toLocaleString("en-US", short ? { month: "short", day: "numeric", hour: "numeric" } : { month: "short", day: "numeric", year: "numeric" });

export default function ExecutedPriceChart() {
  const [period, setPeriod] = useState("30D");
  const [rows, setRows] = useState<Row[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    setStatus("loading"); setHover(null);
    async function load() {
      if (!isSupabaseConfigured()) { setStatus("unavailable"); return; }
      const option = options.find(o => o.label === period)!;
      try {
        const { data, error } = await createClient().rpc("get_market_analytics", {
          p_since: option.hours == null ? null : new Date(Date.now() - option.hours * 3600000).toISOString(),
          p_bucket: option.bucket,
        });
        if (!active) return;
        setRows(error ? [] : data ?? []); setStatus(error ? "unavailable" : "ready");
      } catch { if (active) setStatus("unavailable"); }
    }
    void load(); return () => { active = false; };
  }, [period]);

  const chart = useMemo(() => {
    if (!rows.length) return null;
    const prices = rows.map(r => Number(r.average_price_cents));
    const low = Math.min(...prices), high = Math.max(...prices);
    const padding = Math.max((high-low)*.12, high*.04, 1);
    const min = Math.max(0, low-padding), max = high+padding;
    const first = Date.parse(rows[0].period), last = Date.parse(rows[rows.length-1].period);
    const coords = rows.map((r, i) => ({
      x: rows.length === 1 ? 400 : 12 + (Date.parse(r.period)-first)/Math.max(1,last-first)*776,
      y: 220 - (prices[i]-min)/Math.max(1,max-min)*200,
    }));
    return { coords, guides: [0,1,2,3].map(i => max-(max-min)*i/3), path: coords.length === 1
      ? `12,${coords[0].y} 788,${coords[0].y}`
      : coords.map(p => `${p.x},${p.y}`).join(" ") };
  }, [rows]);
  const index = hover ?? rows.length-1;
  const selected = rows[index];
  return <section className="executed-chart">
    <div className="executed-chart-head"><div><span className="product-eyebrow">EXECUTED SALES</span><h2>Price history</h2>
      <p>Average completed sale price in each time interval.</p></div>
      <div className="product-periods" role="group" aria-label="Price history period">{options.map(o =>
        <button key={o.label} aria-pressed={period === o.label} onClick={() => setPeriod(o.label)}>{o.label}</button>)}</div>
    </div>
    {status === "loading" ? <div className="product-empty">Loading price history…</div> :
      status === "unavailable" ? <div className="product-empty">Price history is currently unavailable.</div> :
      !chart || !rows.length ? <div className="product-empty">No completed sales in this period yet.</div> :
      <>
        <div className="executed-value"><strong>{usd(Number(rows[rows.length-1].average_price_cents))}</strong>
          <TrendBadge kind="price" first={rows.length > 1 ? Number(rows[0].average_price_cents) : null} last={Number(rows[rows.length-1].average_price_cents)}/></div>
        <div className="executed-plot" onPointerMove={e => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX-r.left)/r.width*800;
          let nearest = 0;
          chart.coords.forEach((p, i) => { if (Math.abs(p.x-x)<Math.abs(chart.coords[nearest].x-x)) nearest=i; });
          setHover(nearest);
        }} onPointerLeave={() => setHover(null)}>
          <div className="executed-guides">{chart.guides.map((g,i) => <span key={i}>{usd(Math.round(g))}</span>)}</div>
          <div className="executed-svg">
            {selected && <div className="executed-tooltip">{usd(Number(selected.average_price_cents))} · {dateLabel(selected.period, period === "24H")}</div>}
            <svg viewBox="0 0 800 240" preserveAspectRatio="none" role="img" aria-label="Average executed sale price over time">
              {[20,86.67,153.33,220].map(y => <line key={y} x1="0" x2="800" y1={y} y2={y} className="executed-grid"/>)}
              <polyline points={chart.path} className="executed-line" fill="none" vectorEffect="non-scaling-stroke"/>
              {hover != null && chart.coords[hover] && <line x1={chart.coords[hover].x} x2={chart.coords[hover].x} y1="0" y2="240" className="executed-crosshair"/>}
            </svg>
          </div>
        </div>
        <div className="executed-dates"><span>{dateLabel(rows[0].period, period === "24H")}</span><span>{dateLabel(rows[rows.length-1].period, period === "24H")}</span></div>
        {rows.length === 1 && <small className="single-observation">One recorded interval in this period.</small>}
      </>}
  </section>;
}

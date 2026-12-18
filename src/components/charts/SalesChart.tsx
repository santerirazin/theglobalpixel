"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import FinancialPlot from "@/components/charts/FinancialPlot";
import ChartPlaceholder from "@/components/charts/ChartPlaceholder";
import { TrendBadge } from "@/components/charts/TrendBadge";

type Period = "24H" | "7D" | "30D" | "90D" | "1Y" | "ALL";
type Row = { period: string; trade_count: number };
const options: { value: Period; range: number | null; bucket: string }[] = [
  { value: "24H", range: 86400000, bucket: "hour" }, { value: "7D", range: 7*86400000, bucket: "day" },
  { value: "30D", range: 30*86400000, bucket: "day" }, { value: "90D", range: 90*86400000, bucket: "week" },
  { value: "1Y", range: 365*86400000, bucket: "month" }, { value: "ALL", range: null, bucket: "month" },
];

function bucketStart(date: Date, bucket: string) {
  const d = new Date(date);
  d.setUTCMinutes(0, 0, 0);
  if (bucket !== "hour") d.setUTCHours(0);
  if (bucket === "week") d.setUTCDate(d.getUTCDate() - (d.getUTCDay()+6)%7);
  if (bucket === "month") d.setUTCDate(1);
  return d;
}
function advance(d: Date, bucket: string) {
  const next = new Date(d);
  if (bucket === "hour") next.setUTCHours(next.getUTCHours()+1);
  else if (bucket === "month") next.setUTCMonth(next.getUTCMonth()+1);
  else next.setUTCDate(next.getUTCDate() + (bucket === "week" ? 7 : 1));
  return next;
}

export default function SalesChart() {
  const [period, setPeriod] = useState<Period>("30D");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rangeStart, setRangeStart] = useState<number | null>(null);
  const [previousCount, setPreviousCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    async function load() {
      if (!isSupabaseConfigured()) { setError("Sales data is unavailable."); setLoading(false); return; }
      const option = options.find(o => o.value === period)!;
      const since = option.range ? Date.now() - option.range : null;
      const db = createClient();
      const [result, previous] = await Promise.all([
        db.rpc("get_market_analytics", { p_since: since == null ? null : new Date(since).toISOString(), p_bucket: option.bucket }),
        since == null || option.range == null ? Promise.resolve(null) : db.from("public_market_activity").select("id", { count: "exact", head: true }).gte("created_at", new Date(since-option.range).toISOString()).lt("created_at", new Date(since).toISOString()),
      ]);
      const { data, error } = result;
      if (!active) return;
      if (error) setError(error.message);
      else { setRows(data ?? []); setRangeStart(since); setPreviousCount(previous && !previous.error ? previous.count ?? 0 : null); }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [period]);
  const values = useMemo(() => {
    const bucket = options.find(o => o.value === period)!.bucket;
    if (rangeStart == null && !rows.length) return [];
    const counts = new Map(rows.map(r => [Date.parse(r.period), Number(r.trade_count)]));
    let date = bucketStart(new Date(rangeStart ?? rows[0].period), bucket);
    const end = bucketStart(new Date(), bucket).getTime();
    const result: { time: number; count: number }[] = [];
    while (date.getTime() <= end && result.length < 2000) {
      result.push({ time: date.getTime(), count: counts.get(date.getTime()) ?? 0 });
      date = advance(date, bucket);
    }
    return result;
  }, [rows, period, rangeStart]);
  const max = Math.max(1, ...values.map(v => v.count));
  const coords = values.map((v, i) => ({ x: values.length === 1 ? 400 : i * 800 / (values.length-1), y: 210 - v.count / max * 180 }));
  return <section className="analytics-panel sales-chart-panel">
    <header className="analytics-panel-heading"><div><h2>Pixel purchases</h2><p>Completed purchases per time interval.</p></div>
      <div className="timeframe-tabs" role="group" aria-label="Sales chart timeframe">{options.map(o => <button key={o.value} className={period === o.value ? "active" : ""} aria-pressed={period === o.value} onClick={() => setPeriod(o.value)}>{o.value}</button>)}</div>
    </header>
    <div className="chart-trend"><TrendBadge kind="sales" first={period === "ALL" ? values[0]?.count : previousCount} last={period === "ALL" ? values.at(-1)?.count : values.reduce((sum, v) => sum + v.count, 0)}/><small>{period === "ALL" ? "First to last month" : "Compared with previous period"}</small></div>
    {loading ? <ChartPlaceholder label="Loading purchases"/> : error ? <div className="analytics-empty compact">{error}</div> : !values.length ? <div className="analytics-empty compact">No recorded purchases yet.</div> :
      <div className="sales-line-chart"><FinancialPlot label="Completed pixel purchases over time" points={coords.map((p,i) => ({
        ...p, label: new Date(values[i].time).toLocaleString("en-US"),
        value: `${values[i].count.toLocaleString("en-US")} purchases`,
      }))}/></div>}
  </section>;
}

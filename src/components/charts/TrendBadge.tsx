import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function TrendBadge({ first, last, kind }: { first?: number | null; last?: number | null; kind: "price" | "sales" }) {
  if (first == null || last == null) return <span className="trend-badge neutral">—</span>;
  const delta = last - first;
  const percent = first ? Math.abs(delta / first * 100) : null;
  const amount = kind === "price"
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Math.abs(delta) / 100)
    : Math.abs(delta).toLocaleString("en-US");
  const Icon = delta < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className={`trend-badge ${delta > 0 ? "positive" : delta < 0 ? "negative" : "neutral"}`} aria-label={`Change: ${delta < 0 ? "-" : ""}${amount}`}>
    <Icon size={17}/>{amount} {kind === "price" && <span>({percent == null ? delta === 0 ? "0%" : "—" : `${percent.toFixed(percent % 1 ? 2 : 0)}%`})</span>}
  </span>;
}

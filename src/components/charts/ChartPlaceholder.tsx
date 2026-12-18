export default function ChartPlaceholder({ label = "Loading chart" }: { label?: string }) {
  return <div className="chart-placeholder" role="status" aria-busy="true">
    <span>{label}…</span>
    <div aria-hidden="true"><i/><i/><i/></div>
  </div>;
}

import { scale, priceRange } from "@/lib/charts/scales";
export function ChartPreview({prices,className}:{prices:number[];className:string}) {
  if(!prices.length)return <span className="mini-chart-empty">No completed sales</span>;
  const [lo,hi]=priceRange(Math.min(...prices),Math.max(...prices));
  const x=scale(0,Math.max(1,prices.length-1),4,116),y=scale(lo,hi,40,4);
  const points=prices.map((p,i)=>`${x.forward(i)},${y.forward(p)}`).join(" ");
  return <svg className={className} viewBox="0 0 120 44" preserveAspectRatio="none" role="img" aria-label="Recorded average sale price samples">
    {[10,22,34].map(v=><line key={v} x1="0" x2="120" y1={v} y2={v} stroke="currentColor" opacity=".14"/>)}
    {prices.length===1?<circle cx="4" cy={y.forward(prices[0])} r="2" fill="#579cf0"/>:<polyline points={points} fill="none" stroke="#579cf0" strokeWidth="1.7" vectorEffect="non-scaling-stroke"/>}
  </svg>;
}
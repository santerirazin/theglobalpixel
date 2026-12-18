"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { monotonePath, type PlotPoint } from "@/components/charts/curve";

export default function FinancialPlot({ points, width = 800, height = 240, label, area = true }: {
  points: PlotPoint[]; width?: number; height?: number; label: string; area?: boolean;
}) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId().replace(/:/g, "");
  const path = useMemo(() => monotonePath(points), [points]);
  const line = useRef<SVGPathElement>(null);
  const previousLine = useRef<SVGPathElement>(null);
  const previousPath = useRef("");
  const drawnPath = points.length === 1 ? `M 0 ${points[0].y} L ${width} ${points[0].y}` : path;
  useEffect(() => {
    const old = previousPath.current;
    previousPath.current = drawnPath;
    if (!old || old === drawnPath || !line.current?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const previous = previousLine.current;
    if (!previous) return;
    previous.setAttribute("d", old);
    const fadeOld = previous.animate([{ opacity: .7 }, { opacity: 0 }], { duration: 220, fill: "none" });
    const fadeNew = line.current.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 220 });
    return () => { fadeOld.cancel(); fadeNew.cancel(); };
  }, [drawnPath]);
  const index = active == null ? null : Math.min(active, points.length-1);
  const selected = index == null ? null : points[index];
  const ticks = Array.from({length: Math.min(7, points.length)}, (_, i) => i);
  const gridX = ticks.map((_,i) => points[Math.round(i * (points.length-1) / Math.max(1,ticks.length-1))]?.x);
  function nearest(x: number) {
    if (!points.length) return;
    let best=0;
    points.forEach((p,i) => { if (Math.abs(p.x-x)<Math.abs(points[best].x-x)) best=i; });
    setActive(best);
  }
  return <div className="financial-plot">
    {selected && <div className="financial-tooltip" style={{ left: `${Math.max(14,Math.min(86,selected.x/width*100))}%` }}>
      <strong>{selected.value}</strong><span>{selected.label}</span>{selected.detail && <small>{selected.detail}</small>}
    </div>}
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={label} tabIndex={points.length ? 0 : undefined}
      onPointerMove={e => { const r=e.currentTarget.getBoundingClientRect(); nearest((e.clientX-r.left)/r.width*width); }}
      onPointerDown={e => { const r=e.currentTarget.getBoundingClientRect(); nearest((e.clientX-r.left)/r.width*width); }}
      onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)} onFocus={() => setActive(points.length-1)}
      onKeyDown={e => {
        if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
          e.preventDefault(); setActive(i => Math.max(0, Math.min(points.length-1,(i ?? 0)+(e.key==="ArrowRight"?1:-1))));
        }
        if (e.key==="Escape") setActive(null);
      }}>
      <defs><linearGradient id={`plot-${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#65A9F5" stopOpacity=".22"/><stop offset="1" stopColor="#65A9F5" stopOpacity="0"/></linearGradient></defs>
      {[.083,.36,.64,.917].map(y => <line key={y} x1="0" x2={width} y1={height*y} y2={height*y} className="plot-horizontal"/>)}
      {gridX.map((x,i) => <line key={i} x1={x} x2={x} y1="0" y2={height} className="plot-vertical"/>)}
      {area && points.length>1 && <path d={`${path} L ${points.at(-1)!.x} ${height} L ${points[0].x} ${height} Z`} fill={`url(#plot-${id})`} className="plot-fill"/>}
      <path ref={previousLine} className="plot-previous" fill="none" vectorEffect="non-scaling-stroke"/>
      <path ref={line} d={drawnPath} pathLength="1" className="plot-line" fill="none" vectorEffect="non-scaling-stroke"/>
      {selected && <><line x1={selected.x} x2={selected.x} y1="0" y2={height} className="plot-crosshair"/><circle cx={selected.x} cy={selected.y} r="4" className="plot-highlight"/></>}
    </svg>
  </div>;
}

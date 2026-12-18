// Monotone cubic Hermite interpolation keeps each segment inside its data range.
export type PlotPoint = { x: number; y: number; label: string; value: string; detail?: string };
export function monotonePath(points: {x: number; y: number}[]): string {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  const slopes = points.slice(1).map((p, i) => {
    const dx = p.x - points[i].x;
    return dx > 0 ? (p.y-points[i].y)/dx : 0;
  });
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === points.length-1) return slopes[i-1];
    const a=slopes[i-1], b=slopes[i];
    return a*b <= 0 ? 0 : 2*a*b/(a+b);
  });
  for (let i=0; i<slopes.length; i++) {
    if (slopes[i] === 0) { tangents[i]=0; tangents[i+1]=0; continue; }
    const a=tangents[i]/slopes[i], b=tangents[i+1]/slopes[i];
    const norm=Math.hypot(a,b);
    if (norm>3) { const factor=3/norm; tangents[i]=factor*a*slopes[i]; tangents[i+1]=factor*b*slopes[i]; }
  }
  let path=`M ${points[0].x} ${points[0].y}`;
  for (let i=0; i<points.length-1; i++) {
    const a=points[i], b=points[i+1], dx=b.x-a.x;
    if (dx<=0) path+=` L ${b.x} ${b.y}`;
    else path+=` C ${a.x+dx/3} ${a.y+tangents[i]*dx/3}, ${b.x-dx/3} ${b.y-tangents[i+1]*dx/3}, ${b.x} ${b.y}`;
  }
  return path;
}

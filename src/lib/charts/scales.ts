export type Domain = { start: number; end: number };
export function scale(a: number, b: number, x: number, y: number) {
  const span = b-a || 1, pixels = y-x || 1;
  return { forward: (v: number) => x+(v-a)/span*pixels, inverse: (p: number) => a+(p-x)/pixels*span };
}
export function priceRange(low: number, high: number): [number, number] {
  const padding = Math.max((high-low)*.08, high*.002, 1);
  return [Math.max(0,low-padding), high+padding];
}
export function clampDomain(domain: Domain, bounds: Domain): Domain {
  const total = Math.max(1,bounds.end-bounds.start);
  const span = Math.min(total,Math.max(1,domain.end-domain.start));
  const start = Math.max(bounds.start,Math.min(bounds.end-span,domain.start));
  return {start,end:start+span};
}
export function zoomDomain(domain: Domain, bounds: Domain, factor: number, anchor: number): Domain {
  const ratio = Math.max(0,Math.min(1,anchor));
  const span = domain.end-domain.start;
  const next = Math.max(1,span*factor);
  const start = domain.start+span*ratio-next*ratio;
  return clampDomain({start,end:start+next},bounds);
}
export function panDomain(domain: Domain, bounds: Domain, delta: number): Domain {
  return clampDomain({start:domain.start+delta,end:domain.end+delta},bounds);
}
export function limitDomain(domain:Domain, candles:readonly {time:number;end:number}[], maxBars=1500):Domain {
  const first=(time:number)=>{
    let lo=0,hi=candles.length;
    while(lo<hi){const mid=Math.floor((lo+hi)/2);if(candles[mid].end<=time)lo=mid+1;else hi=mid;}
    return lo;
  };
  const a=first(domain.start),b=first(domain.end);
  if(b-a<=maxBars)return domain;
  const start=Math.max(a,Math.floor((a+b-maxBars)/2)),last=Math.min(candles.length-1,start+maxBars-1);
  return {start:Math.max(domain.start,candles[start].time),end:Math.min(domain.end,candles[last].end)};
}
export function chartLayout(width: number, height: number, panels: number) {
  const axis = width < 440 ? 62 : 78, right = Math.max(1,width-axis);
  const bottom = Math.max(1,height-26), volumeHeight = Math.max(44,Math.min(90,bottom*.23));
  const indicatorHeight = panels ? Math.min(70,Math.max(42,bottom*.18)) : 0;
  const priceBottom = Math.max(24,bottom-volumeHeight-indicatorHeight*panels);
  return {left:0,right,bottom,priceTop:10,priceBottom,volumeBottom:priceBottom+volumeHeight,indicatorHeight};
}

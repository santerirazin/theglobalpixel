import type { Candle } from "./data";
import { usd, utcLabel } from "./data";
import { chartLayout, priceRange, scale, type Domain } from "./scales";
import { sma, ema, rsi, macd, bollinger, type Series } from "./indicators";

export type ChartType = "Candle" | "Line" | "Area" | "OHLC";
export type Indicator = "SMA" | "EMA" | "BB" | "RSI" | "MACD" | "Volume MA";
export type Settings = { type: ChartType; enabled: Indicator[]; period: number; multiplier: number; fast: number; slow: number; signal: number };
export type Metric = "price" | "count" | "volume";
export type Palette = { background: string; text: string; muted: string; grid: string; up: string; down: string; accent: string; line: string };
export type Frame = ReturnType<typeof makeFrame>;
function firstAfter(candles:Candle[],time:number) {
  let lo=0,hi=candles.length;
  while(lo<hi){const mid=Math.floor((lo+hi)/2);if(candles[mid].end<=time)lo=mid+1;else hi=mid;}
  return lo;
}
const calculations = new WeakMap<Candle[],{key:string;prices:number[];volumes:number[];sma:Series;ema:Series;bands:ReturnType<typeof bollinger>;rsi:Series;macd:ReturnType<typeof macd>}>();
function calculated(candles:Candle[],s:Settings) {
  const key=JSON.stringify([s.enabled,s.period,s.multiplier,s.fast,s.slow,s.signal]);
  const old=calculations.get(candles);if(old?.key===key)return old;
  const prices=candles.map(c=>c.close),volumes=candles.map(c=>c.volume);
  const result={key,prices,volumes,sma:s.enabled.includes("SMA")?sma(prices,s.period):[],
    ema:s.enabled.includes("EMA")?ema(prices,s.period):[],
    bands:s.enabled.includes("BB")?bollinger(prices,s.period,s.multiplier):{middle:[],upper:[],lower:[]},
    rsi:s.enabled.includes("RSI")?rsi(prices,s.period):[],
    macd:s.enabled.includes("MACD")?macd(prices,s.fast,s.slow,s.signal):{line:[],signal:[],histogram:[]}};
  calculations.set(candles,result);return result;
}
export function makeFrame(candles: Candle[], domain: Domain, width: number, height: number, settings: Settings, metric: Metric, manualRange?:[number,number]|null) {
  const panels = metric === "price" ? settings.enabled.filter(i=>i==="RSI" || i==="MACD") : [];
  const baseLayout = chartLayout(width,height,panels.length);
  const layout = metric==="price"?baseLayout:{...baseLayout,priceBottom:baseLayout.bottom,volumeBottom:baseLayout.bottom};
  const visible:{c:Candle;i:number}[]=[];
  for(let i=firstAfter(candles,domain.start);i<candles.length && candles[i].time<domain.end;i++)visible.push({c:candles[i],i});
  let low=Infinity, high=-Infinity, maxVolume=1;
  for (const {c} of visible) {
    low=Math.min(low,metric === "price" ? c.low : 0);
    high=Math.max(high,metric === "price" ? c.high : metric === "count" ? c.count : c.volume);
    maxVolume=Math.max(maxVolume,c.volume);
  }
  if (!Number.isFinite(low)) {low=0; high=1;}
  const range = metric === "price" ? manualRange ?? priceRange(low,high) : [0,Math.max(1,high*1.08)];
  const axisText=metric==="count"?Math.round(range[1]).toLocaleString("en-US"):usd(range[1]);
  layout.right=Math.max(1,width-Math.min(width*.38,Math.max(width<440?62:78,axisText.length*6.5+12)));
  const x = scale(domain.start,domain.end,0,layout.right);
  const y=scale(range[0],range[1],layout.priceBottom,layout.priceTop);
  const volume=scale(0,maxVolume*1.08,layout.volumeBottom-3,layout.priceBottom+12);
  return {layout,x,y,volume,visible,panels,range,domain,width,height};
}
export function paint(ctx: CanvasRenderingContext2D, frame: Frame, candles: Candle[], settings: Settings, metric: Metric, p: Palette) {
  const {layout:l,x,y,volume,visible,panels,domain}=frame;
  const {right,bottom,priceTop,priceBottom,volumeBottom,indicatorHeight}=l;
  ctx.clearRect(0,0,frame.width,frame.height);
  ctx.fillStyle=p.background; ctx.fillRect(0,0,frame.width,frame.height);
  ctx.font="11px system-ui, sans-serif"; ctx.textBaseline="middle";
  const line=(x1:number,y1:number,x2:number,y2:number,color:string,w=1)=>{
    ctx.strokeStyle=color; ctx.lineWidth=w; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  };
  const label=(s:string,xx:number,yy:number,color=p.muted)=>{ctx.fillStyle=color;ctx.fillText(s,xx,yy);};
  const format=(v:number)=>metric === "count" ? Math.round(v).toLocaleString("en-US") : usd(v);
  for (let i=0;i<=4;i++) {
    const yy=priceTop+(priceBottom-priceTop)*i/4;
    line(0,yy,right,yy,p.grid);
    label(format(y.inverse(yy)),right+6,yy);
  }
  const ticks=Math.max(2,Math.floor(right/105));
  for (let i=0;i<=ticks;i++) {
    const xx=right*i/ticks, t=x.inverse(xx);
    line(xx,priceTop,xx,bottom,p.grid);
    const d=new Date(t*1000), span=domain.end-domain.start;
    const text=span < 86400*2 ? utcLabel(t,true) : new Intl.DateTimeFormat("en-US",{timeZone:"UTC",month:"short",day:"numeric", ...(span>31536000?{year:"2-digit"}:{})}).format(d);
    const tw=ctx.measureText(text).width;
    label(text,Math.max(2,Math.min(right-tw,xx-tw/2)),bottom+13);
  }
  line(right,0,right,bottom,p.grid); line(0,bottom,right,bottom,p.grid);
  ctx.save();ctx.beginPath();ctx.rect(0,priceTop,right,priceBottom-priceTop);ctx.clip();
  const series=calculated(candles,settings), prices=series.prices;
  const drawSeries=(series:Series,sy:ReturnType<typeof scale>,color:string)=>{
    ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.beginPath();let started=false;
    for(const {c,i} of visible) {const v=series[i]; if(v==null){started=false;continue;} const xx=x.forward(c.time+(c.end-c.time)/2), yy=sy.forward(v); if(!started){ctx.moveTo(xx,yy);started=true;}else ctx.lineTo(xx,yy);}
    ctx.stroke();
  };
  const barWidth=(c:Candle)=>Math.max(1,Math.min(18,Math.abs(x.forward(c.end)-x.forward(c.time))*.68));
  if(metric !== "price") {
    for(const {c} of visible) {const xx=x.forward((c.time+c.end)/2), yy=y.forward(metric==="count"?c.count:c.volume);ctx.fillStyle=p.accent;ctx.fillRect(xx-barWidth(c)/2,yy,barWidth(c),priceBottom-yy);}
  } else {
    const type=settings.type;
    if(type==="Candle" || type==="OHLC") {
      for(const {c} of visible) {
        const xx=x.forward((c.time+c.end)/2), w=barWidth(c), color=c.close>=c.open?p.up:p.down;
        line(xx,y.forward(c.high),xx,y.forward(c.low),color);
        const yo=y.forward(c.open), yc=y.forward(c.close);
        if(type==="OHLC") {line(xx-w/2,yo,xx,yo,color);line(xx,yc,xx+w/2,yc,color);}
        else {ctx.fillStyle=color;ctx.fillRect(xx-w/2,Math.min(yo,yc)-Math.max(0,2-Math.abs(yc-yo))/2,w,Math.max(2,Math.abs(yc-yo)));}
      }
    } else {
      if(type==="Area" && visible.length) {
        ctx.beginPath();const first=visible[0],last=visible[visible.length-1];
        ctx.moveTo(x.forward((first.c.time+first.c.end)/2),priceBottom);
        for(const {c} of visible)ctx.lineTo(x.forward((c.time+c.end)/2),y.forward(c.close));
        ctx.lineTo(x.forward((last.c.time+last.c.end)/2),priceBottom);ctx.closePath();
        ctx.fillStyle=p.accent;ctx.globalAlpha=.12;ctx.fill();ctx.globalAlpha=1;
      }
      drawSeries(prices,y,p.accent);
    }
    const colors=["#e9ad55","#8e92ed","#64b9d1"];
    if(settings.enabled.includes("SMA"))drawSeries(series.sma,y,colors[0]);
    if(settings.enabled.includes("EMA"))drawSeries(series.ema,y,colors[1]);
    if(settings.enabled.includes("BB")) {const b=series.bands;drawSeries(b.upper,y,colors[2]);drawSeries(b.lower,y,colors[2]);drawSeries(b.middle,y,colors[0]);}
  }
  ctx.restore();
  if(metric==="price") {
    const last=candles[candles.length-1];
    if(last && last.time>=domain.start && last.time<domain.end) {
      const yy=y.forward(last.close);ctx.setLineDash([3,3]);line(0,yy,right,yy,p.accent);ctx.setLineDash([]);
      ctx.fillStyle=p.accent;ctx.fillRect(right,yy-9,frame.width-right,18);label(usd(last.close),right+4,yy,p.background);
    }
    line(0,priceBottom,right,priceBottom,p.grid); label("Volume · USD",5,priceBottom+8);
    ctx.save();ctx.beginPath();ctx.rect(0,priceBottom+10,right,volumeBottom-priceBottom-10);ctx.clip();
    for(const {c} of visible) {const xx=x.forward((c.time+c.end)/2), yy=volume.forward(c.volume), w=barWidth(c);ctx.fillStyle=c.close>=c.open?p.up:p.down;ctx.globalAlpha=.7;ctx.fillRect(xx-w/2,yy,w,Math.max(1,volumeBottom-3-yy));}
    ctx.globalAlpha=1;
    if(settings.enabled.includes("Volume MA"))drawSeries(sma(series.volumes,settings.period),volume,"#e9ad55");
    ctx.restore();
    let top=volumeBottom;
    const r=series.rsi;
    const m=panels.includes("MACD")?series.macd:null;
    for(const panel of panels) {
      line(0,top,right,top,p.grid);label(panel,5,top+9);
      let lo=0, hi=100;
      if(panel==="MACD" && m) {lo=0;hi=0;for(const s of [m.line,m.signal,m.histogram])for(const v of s)if(v!==null){lo=Math.min(lo,v);hi=Math.max(hi,v);} if(lo===hi){lo=-1;hi=1;}}
      const sy=scale(lo,hi,top+indicatorHeight-4,top+13);
      ctx.save();ctx.beginPath();ctx.rect(0,top+11,right,indicatorHeight-11);ctx.clip();
      if(panel==="RSI") {for(const level of [30,70]){ctx.setLineDash([3,3]);line(0,sy.forward(level),right,sy.forward(level),p.grid);ctx.setLineDash([]);}drawSeries(r,sy,"#a49af5");}
      else if(m) {for(const {c,i} of visible){const v=m.histogram[i];if(v==null)continue;const xx=x.forward((c.time+c.end)/2), a=sy.forward(0), b=sy.forward(v),w=barWidth(c);ctx.fillStyle=v>=0?p.up:p.down;ctx.fillRect(xx-w/2,Math.min(a,b),w,Math.max(1,Math.abs(a-b)));}drawSeries(m.line,sy,p.accent);drawSeries(m.signal,sy,"#e9ad55");}
      ctx.restore();label(panel==="RSI"?"100":usd(hi),right+5,top+15);top+=indicatorHeight;
    }
  }
}

"use client";
import {useEffect,useRef,useState} from "react";
import {usd} from "@/lib/charts/data";
export type Bin={bucket:number;lowest_price_cents:number;highest_price_cents:number;trade_count:number;volume_cents:number};
export function DistributionChart({bins}:{bins:Bin[]}) {
  const ref=useRef<HTMLCanvasElement>(null),[selected,setSelected]=useState<number|null>(null),[theme,setTheme]=useState(0);
  useEffect(()=>{const o=new MutationObserver(()=>setTheme(n=>n+1));o.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});return ()=>o.disconnect();},[]);
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    const draw=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
      canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
      const c=canvas.getContext("2d");if(!c)return;c.setTransform(dpr,0,0,dpr,0,0);
      const css=getComputedStyle(canvas), color=(n:string,f:string)=>css.getPropertyValue("--chart-"+n).trim()||f;
      const text=color("muted","#9ba7b6"),grid=color("grid","#27303b"),accent=color("accent","#579cf0");
      const w=rect.width,h=rect.height,left=10,right=Math.max(left+1,w-12),top=16,bottom=h-55;
      const max=Math.max(1,...bins.map(b=>b.trade_count)),step=(right-left)/Math.max(1,bins.length);
      c.font="11px system-ui";c.textBaseline="middle";
      for(let i=0;i<=4;i++){const y=bottom-(bottom-top)*i/4;c.strokeStyle=grid;c.beginPath();c.moveTo(left,y);c.lineTo(right,y);c.stroke();}
      bins.forEach((b,i)=>{const x=left+i*step,y=bottom-(bottom-top)*b.trade_count/max;c.fillStyle=accent;c.globalAlpha=selected===null||selected===i?1:.5;c.fillRect(x+step*.16,y,step*.68,bottom-y);c.globalAlpha=1;
        if(i%Math.max(1,Math.ceil(bins.length/4))===0){c.fillStyle=text;const label=usd(b.lowest_price_cents);c.fillText(label,Math.max(0,Math.min(w-c.measureText(label).width,x)),bottom+15);}
      });
    };
    const observer=new ResizeObserver(draw);observer.observe(canvas);draw();return ()=>observer.disconnect();
  },[bins,selected,theme]);
  const active=selected===null?null:bins[selected];
  return <section className="tgp-chart"><header className="tgp-chart-header"><div><div className="tgp-chart-kicker">TGP · EXECUTED TRADES</div><h2>Sale price distribution</h2><p>Completed sales by price range.</p></div></header>
    {bins.length?<><output className="chart-readout">{active?`${usd(active.lowest_price_cents)}–${usd(active.highest_price_cents)} · ${active.trade_count} sales`:"Select a bar to inspect its range."}</output>
    <canvas ref={ref} style={{width:"100%",height:220,display:"block"}} role="img" aria-label="Distribution of completed sale prices" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setSelected(Math.max(0,Math.min(bins.length-1,Math.floor((e.clientX-r.left-10)/Math.max(1,r.width-22)*bins.length))));}} onPointerLeave={()=>setSelected(null)}/>
    <details><summary>Price ranges</summary><ul>{bins.map(b=><li key={b.bucket}>{usd(b.lowest_price_cents)}–{usd(b.highest_price_cents)} · {b.trade_count} sales</li>)}</ul></details></>:<div className="chart-empty">No completed sales in this period.</div>}
  </section>;
}
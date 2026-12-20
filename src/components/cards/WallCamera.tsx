"use client";

import {forwardRef, useCallback, useEffect, useImperativeHandle, useRef} from "react";
import {Maximize2, Minus, Plus} from "lucide-react";
import {CARD_HEIGHT, CARD_WIDTH, SIDE, STEP_X, STEP_Y, WORLD_HEIGHT, WORLD_WIDTH, cardAt, cardCenter, clampCamera, overview, zoomAt, type Camera, type Viewport} from "@/lib/cards/geometry";
import type {LocalCard} from "@/lib/cards/local-store";
import styles from "./wall.module.css";

export type WallControls = {focusCard: (id: number) => void; reset: () => void};
type Props = {cards: LocalCard[]; selected: number | null; onSelect: (id: number) => void};
type Point = {x: number; y: number};

const WallCamera = forwardRef<WallControls, Props>(function WallCamera({cards, selected, onSelect}, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<Viewport>({width:1,height:1});
  const camera = useRef<Camera>(overview(view.current));
  const initialized = useRef(false);
  const frame = useRef(0);
  const animation = useRef(0);
  const highlightFrame = useRef(0);
  const highlight = useRef<{id:number; started:number} | null>(null);
  const pattern = useRef<HTMLCanvasElement | null>(null);
  const images = useRef(new Map<number,{source:Blob; bitmap:ImageBitmap}>());
  const pendingImages = useRef(new Map<number,Blob>());
  const failedImages = useRef(new WeakSet<Blob>());
  const requestDraw = useRef<()=>void>(()=>{});
  const mounted = useRef(true);
  const data = useRef({cards, selected, byId:new Map(cards.map(card=>[card.id,card]))});
  const hover = useRef<number | null>(null);
  const hoverLift = useRef(0);
  const hoverFrame = useRef(0);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{start:Point; moved:boolean} | null>(null);
  const reduced = useRef(false);

  const draw = useCallback(()=>{
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const {width,height} = view.current, c = camera.current;
    const dpr = el.width/width;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    const left = c.x-width/(2*c.zoom), right = c.x+width/(2*c.zoom);
    const top = c.y-height/(2*c.zoom), bottom = c.y+height/(2*c.zoom);
    // Decode thumbnails only near the current viewport, in small batches.
    const visible=data.current.cards.filter(card=>{
      const p=cardCenter(card.id);
      return p.x+CARD_WIDTH/2>=left&&p.x-CARD_WIDTH/2<=right&&p.y+CARD_HEIGHT/2>=top&&p.y-CARD_HEIGHT/2<=bottom;
    });
    if(visible.length>256) {
      const distance=(id:number)=>{const p=cardCenter(id);return (p.x-c.x)**2+(p.y-c.y)**2;};
      visible.sort((a,b)=>distance(a.id)-distance(b.id));
      visible.length=256;
    }
    const wanted=new Set(visible.map(card=>card.id));
    for(const card of visible) {
      if(pendingImages.current.size>=4)break;
      if(images.current.has(card.id)||pendingImages.current.has(card.id)||failedImages.current.has(card.thumbnail))continue;
      if(images.current.size>=256) {
        const old=[...images.current.keys()].find(id=>!wanted.has(id));
        if(old===undefined)continue;
        images.current.get(old)?.bitmap.close();images.current.delete(old);
      }
      pendingImages.current.set(card.id,card.thumbnail);
      void createImageBitmap(card.thumbnail).then(bitmap=>{
        if(!mounted.current||data.current.byId.get(card.id)?.thumbnail!==card.thumbnail){bitmap.close();return;}
        const old=images.current.get(card.id);old?.bitmap.close();
        images.current.set(card.id,{source:card.thumbnail,bitmap});
      }).catch(()=>{failedImages.current.add(card.thumbnail);}).finally(()=>{
        pendingImages.current.delete(card.id);
        if(mounted.current)requestDraw.current();
      });
    }
    // At overview scale, align the cards to physical pixels to keep the grid crisp.
    if(c.zoom*CARD_WIDTH<24) {
      const snap=(n:number)=>Math.round(n*dpr)/dpr;
      const sx=(x:number)=>(x-c.x)*c.zoom+width/2;
      const sy=(y:number)=>(y-c.y)*c.zoom+height/2;
      const path=new Path2D();
      for(let row=Math.max(0,Math.floor(top/STEP_Y));row<Math.min(SIDE,Math.ceil(bottom/STEP_Y));row++) {
        const y=snap(sy(row*STEP_Y));
        const endY=Math.min(snap(sy(row*STEP_Y+CARD_HEIGHT)),snap(sy((row+1)*STEP_Y))-1/dpr);
        for(let col=Math.max(0,Math.floor(left/STEP_X));col<Math.min(SIDE,Math.ceil(right/STEP_X));col++) {
          const x=snap(sx(col*STEP_X));
          const endX=Math.min(snap(sx(col*STEP_X+CARD_WIDTH)),snap(sx((col+1)*STEP_X))-1/dpr);
          if(endX>x&&endY>y)path.rect(x,y,endX-x,endY-y);
        }
      }
      ctx.fillStyle="#fff";ctx.fill(path);
    }
    ctx.translate(width/2-c.x*c.zoom,height/2-c.y*c.zoom);
    ctx.scale(c.zoom,c.zoom);
    ctx.save();
    ctx.beginPath(); ctx.rect(0,0,WORLD_WIDTH,WORLD_HEIGHT); ctx.clip();
    const fill = c.zoom*CARD_WIDTH>=24 && c.zoom<.7 && pattern.current && ctx.createPattern(pattern.current,"repeat");
    if (fill) {ctx.fillStyle=fill;ctx.fillRect(0,0,WORLD_WIDTH,WORLD_HEIGHT);}
    if(c.zoom>=.7) {
      ctx.fillStyle="#fff";ctx.shadowColor="rgba(255,255,255,.25)";ctx.shadowBlur=3*c.zoom;
      for(let row=Math.max(0,Math.floor(top/STEP_Y));row<Math.min(SIDE,Math.ceil(bottom/STEP_Y));row++) {
        for(let col=Math.max(0,Math.floor(left/STEP_X));col<Math.min(SIDE,Math.ceil(right/STEP_X));col++) {
          ctx.beginPath();ctx.roundRect(col*STEP_X+2,row*STEP_Y+2,CARD_WIDTH-4,CARD_HEIGHT-4,5);ctx.fill();
        }
      }
      ctx.shadowBlur=0;
    }
    if (c.zoom*CARD_WIDTH >= 16) {
      ctx.fillStyle="#333638";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.font="500 17px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      for (let row=Math.max(0,Math.floor(top/STEP_Y));row<Math.min(SIDE,Math.ceil(bottom/STEP_Y));row++) {
        for (let col=Math.max(0,Math.floor(left/STEP_X));col<Math.min(SIDE,Math.ceil(right/STEP_X));col++) {
          const id=row*SIDE+col+1;
          if (!data.current.byId.has(id)) ctx.fillText(String(id),col*STEP_X+CARD_WIDTH/2,row*STEP_Y+CARD_HEIGHT/2);
        }
      }
    }
    for (const [id,{bitmap}] of images.current) {
      if(!data.current.byId.has(id))continue;
      const center=cardCenter(id), x=center.x-CARD_WIDTH/2, y=center.y-CARD_HEIGHT/2;
      if(x+CARD_WIDTH<left||x>right||y+CARD_HEIGHT<top||y>bottom)continue;
      ctx.save();ctx.beginPath();ctx.roundRect(x+1,y+1,CARD_WIDTH-2,CARD_HEIGHT-2,5);ctx.clip();
      ctx.drawImage(bitmap,x,y,CARD_WIDTH,CARD_HEIGHT);ctx.restore();
    }
    if (hover.current && c.zoom*CARD_WIDTH >= 12) {
      const id=hover.current, center=cardCenter(id), lift=hoverLift.current;
      ctx.save();ctx.translate(center.x,center.y);ctx.scale(1+lift*.025,1+lift*.025);
      ctx.shadowColor="rgba(220,230,255,.55)";ctx.shadowBlur=8*lift;
      ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(-CARD_WIDTH/2,-CARD_HEIGHT/2,CARD_WIDTH,CARD_HEIGHT,5);ctx.fill();
      ctx.shadowBlur=0;
      const bitmap=images.current.get(id)?.bitmap;
      if(data.current.byId.has(id)&&bitmap) {
        ctx.clip();ctx.drawImage(bitmap,-CARD_WIDTH/2,-CARD_HEIGHT/2,CARD_WIDTH,CARD_HEIGHT);
      } else if(!data.current.byId.has(id)) {
        ctx.fillStyle="#333638";ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.font="500 17px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";ctx.fillText(String(id),0,0);
      }
      ctx.restore();
    }
    for (const id of new Set([hover.current,data.current.selected])) {
      if (!id) continue;
      const center=cardCenter(id);
      ctx.strokeStyle="#b9c9e6";ctx.lineWidth=Math.min(3,2/c.zoom);
      ctx.beginPath();ctx.roundRect(center.x-CARD_WIDTH/2+1,center.y-CARD_HEIGHT/2+1,CARD_WIDTH-2,CARD_HEIGHT-2,5);ctx.stroke();
    }
    ctx.restore();
    const spot=highlight.current;
    if(spot) {
      const elapsed=performance.now()-spot.started;
      const strength=reduced.current?1:Math.max(0,Math.min(1,(2200-elapsed)/650));
      const p=cardCenter(spot.id);
      ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=strength;
      ctx.shadowColor="rgba(255,255,255,.9)";ctx.shadowBlur=18*strength;
      ctx.strokeStyle="#fff";ctx.lineWidth=2/c.zoom;
      ctx.beginPath();ctx.roundRect(-CARD_WIDTH/2,-CARD_HEIGHT/2,CARD_WIDTH,CARD_HEIGHT,5);ctx.stroke();
      ctx.shadowBlur=0;ctx.scale(1/c.zoom,1/c.zoom);
      const label="Card #"+spot.id.toLocaleString("en-US");
      ctx.font="600 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      const w=ctx.measureText(label).width+18, y=-CARD_HEIGHT*c.zoom/2-29;
      ctx.fillStyle="#24252b";ctx.beginPath();ctx.roundRect(-w/2,y,w,22,8);ctx.fill();
      ctx.strokeStyle="rgba(255,255,255,.7)";ctx.lineWidth=1;ctx.stroke();
      ctx.fillStyle="#fff";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,0,y+11);
      ctx.restore();
    }
  }, []);

  const redraw = useCallback(()=>{
    if (frame.current) return;
    frame.current=requestAnimationFrame(()=>{frame.current=0;draw();});
  },[draw]);
  useEffect(()=>{requestDraw.current=redraw;},[redraw]);
  const stop = useCallback(()=>{if(animation.current)cancelAnimationFrame(animation.current);animation.current=0;},[]);
  const clearHighlight=useCallback(()=>{
    if(highlightFrame.current)cancelAnimationFrame(highlightFrame.current);
    highlightFrame.current=0;highlight.current=null;redraw();
  },[redraw]);
  const showHighlight=useCallback((id:number)=>{
    clearHighlight();highlight.current={id,started:performance.now()};
    const tick=()=>{
      if(!highlight.current)return;
      if(performance.now()-highlight.current.started>=2200){clearHighlight();return;}
      redraw();highlightFrame.current=requestAnimationFrame(tick);
    };
    highlightFrame.current=requestAnimationFrame(tick);redraw();
  },[clearHighlight,redraw]);
  const setHover = useCallback((id:number|null)=>{
    if(hover.current===id)return;
    if(hoverFrame.current)cancelAnimationFrame(hoverFrame.current);
    hover.current=id;hoverLift.current=reduced.current?1:0;redraw();
    if(!id||reduced.current)return;
    let start=0;
    const tick=(time:number)=>{
      if(!start)start=time;
      hoverLift.current=Math.min(1,(time-start)/140);redraw();
      if(hoverLift.current<1)hoverFrame.current=requestAnimationFrame(tick);else hoverFrame.current=0;
    };
    hoverFrame.current=requestAnimationFrame(tick);
  },[redraw]);
  const animate = useCallback((target:Camera, cinematic=false, onComplete?:()=>void)=>{
    stop();clearHighlight();
    const start={...camera.current}, fit=overview(view.current);
    const viaOverview=cinematic&&start.zoom>fit.zoom*1.08;
    if (reduced.current) {camera.current=clampCamera(target,view.current);redraw();onComplete?.();return;}
    const duration=viaOverview?1850:cinematic?1200:180;
    let began=0;
    const tick=(time:number)=>{
      if(!began)began=time;
      const t=Math.min(1,(time-began)/duration);
      const a=viaOverview&&t>=.42?fit:start;
      const b=viaOverview&&t<.42?fit:target;
      const raw=viaOverview?(t<.42?t/.42:(t-.42)/.58):t;
      const e=raw*raw*(3-2*raw);
      camera.current=clampCamera({x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e,zoom:Math.exp(Math.log(a.zoom)+(Math.log(b.zoom)-Math.log(a.zoom))*e)},view.current);
      redraw();
      if(t<1)animation.current=requestAnimationFrame(tick);else {animation.current=0;onComplete?.();}
    };
    animation.current=requestAnimationFrame(tick);
  },[redraw,stop,clearHighlight]);
  useImperativeHandle(ref,()=>({
    focusCard(id) {const p=cardCenter(id);animate({...p,zoom:1.55},true,()=>showHighlight(id));},
    reset() {animate(overview(view.current));}
  }),[animate,showHighlight]);

  useEffect(()=>{
    data.current={cards,selected,byId:new Map(cards.map(card=>[card.id,card]))};redraw();
  },[cards,selected,redraw]);
  useEffect(()=>{
    const cache=images.current;
    const current=new Map(cards.map(card=>[card.id,card.thumbnail]));
    for(const [id,entry] of cache) {
      if(current.get(id)!==entry.source){entry.bitmap.close();cache.delete(id);}
    }
    redraw();
  },[cards,redraw]);
  useEffect(()=>{
    mounted.current=true;
    const cache=images.current;
    return ()=>{mounted.current=false;for(const entry of cache.values())entry.bitmap.close();cache.clear();};
  },[]);
  useEffect(()=>{
    const el=canvas.current, container=host.current;
    if(!el||!container)return;
    reduced.current=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tile=document.createElement("canvas");tile.width=STEP_X;tile.height=STEP_Y;
    const ctx=tile.getContext("2d");
    if(ctx) {
      ctx.shadowColor="rgba(255,255,255,.25)";ctx.shadowBlur=3;
      ctx.fillStyle="#fff";ctx.beginPath();ctx.roundRect(2,2,CARD_WIDTH-4,CARD_HEIGHT-4,5);ctx.fill();
      ctx.shadowBlur=0;ctx.strokeStyle="rgba(190,195,205,.7)";ctx.lineWidth=1;ctx.stroke();
    }
    pattern.current=tile;
    const resize=()=>{
      const width=container.clientWidth,height=container.clientHeight;
      if(!width||!height)return;
      const previous=view.current;
      view.current={width,height};
      const dpr=Math.min(window.devicePixelRatio||1,2);
      el.width=Math.round(width*dpr);el.height=Math.round(height*dpr);
      if(!initialized.current){camera.current=overview(view.current);initialized.current=true;}
      else {
        const oldFit=overview(previous).zoom;
        const zoom=camera.current.zoom<=oldFit*1.08?overview(view.current).zoom:camera.current.zoom;
        camera.current=clampCamera({...camera.current,zoom},view.current);
      }
      redraw();
    };
    const observer=new ResizeObserver(resize);observer.observe(container);resize();
    return ()=>{observer.disconnect();stop();if(frame.current)cancelAnimationFrame(frame.current);if(hoverFrame.current)cancelAnimationFrame(hoverFrame.current);if(highlightFrame.current)cancelAnimationFrame(highlightFrame.current);frame.current=0;};
  },[redraw,stop]);
  useEffect(()=>{
    const el=canvas.current;if(!el)return;
    const wheel=(event:WheelEvent)=>{
      event.preventDefault();
      const rect=el.getBoundingClientRect();
      const target=zoomAt(camera.current,view.current,event.clientX-rect.left,event.clientY-rect.top,Math.exp(-Math.max(-120,Math.min(120,event.deltaY))*.003));
      animate(target);
    };
    el.addEventListener("wheel",wheel,{passive:false});
    return ()=>el.removeEventListener("wheel",wheel);
  },[animate]);

  function localPoint(event:React.PointerEvent<HTMLCanvasElement>):Point {
    const rect=event.currentTarget.getBoundingClientRect();
    return {x:event.clientX-rect.left,y:event.clientY-rect.top};
  }
  function hit(p:Point) {
    const c=camera.current,v=view.current;
    return cardAt(c.x+(p.x-v.width/2)/c.zoom,c.y+(p.y-v.height/2)/c.zoom);
  }
  function down(event:React.PointerEvent<HTMLCanvasElement>) {
    stop();clearHighlight();const p=localPoint(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId,p);
    if(pointers.current.size===1)gesture.current={start:p,moved:false};
    else if(gesture.current)gesture.current.moved=true;
  }
  function move(event:React.PointerEvent<HTMLCanvasElement>) {
    const p=localPoint(event), old=pointers.current.get(event.pointerId);
    if(!old) {
      if(event.pointerType==="mouse")setHover(hit(p));
      return;
    }
    const before=[...pointers.current.values()];
    pointers.current.set(event.pointerId,p);
    const after=[...pointers.current.values()];
    if(gesture.current&&Math.hypot(p.x-gesture.current.start.x,p.y-gesture.current.start.y)>5)gesture.current.moved=true;
    if(before.length>=2&&after.length>=2) {
      const distance=(points:Point[])=>Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
      const midpoint={x:(after[0].x+after[1].x)/2,y:(after[0].y+after[1].y)/2};
      const ratio=distance(after)/Math.max(1,distance(before));
      camera.current=zoomAt(camera.current,view.current,midpoint.x,midpoint.y,ratio);
      camera.current=clampCamera({...camera.current,x:camera.current.x-(midpoint.x-(before[0].x+before[1].x)/2)/camera.current.zoom,y:camera.current.y-(midpoint.y-(before[0].y+before[1].y)/2)/camera.current.zoom},view.current);
    } else {
      camera.current=clampCamera({...camera.current,x:camera.current.x-(p.x-old.x)/camera.current.zoom,y:camera.current.y-(p.y-old.y)/camera.current.zoom},view.current);
    }
    setHover(null);redraw();
  }
  function up(event:React.PointerEvent<HTMLCanvasElement>) {
    if(!pointers.current.has(event.pointerId))return;
    const click=pointers.current.size===1 && gesture.current && !gesture.current.moved && event.type==="pointerup";
    pointers.current.delete(event.pointerId);
    if(click){const id=hit(localPoint(event));if(id)onSelect(id);}
    if(!pointers.current.size)gesture.current=null;
  }
  function zoom(factor:number) {
    animate(zoomAt(camera.current,view.current,view.current.width/2,view.current.height/2,factor));
  }
  return <div className={styles.camera} ref={host}>
    <canvas ref={canvas} className={styles.canvas} tabIndex={0} aria-label="Interactive 100 by 100 card wall. Drag to pan, scroll or pinch to zoom. Use arrow keys to pan and Enter to select."
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onPointerLeave={()=>setHover(null)}
      onKeyDown={event=>{
        const c=camera.current, step=80/c.zoom;
        const delta:Record<string,Point>={ArrowLeft:{x:-step,y:0},ArrowRight:{x:step,y:0},ArrowUp:{x:0,y:-step},ArrowDown:{x:0,y:step}};
        if(delta[event.key]){event.preventDefault();const d=delta[event.key];animate(clampCamera({...c,x:c.x+d.x,y:c.y+d.y},view.current));}
        else if(event.key==="+"||event.key==="="){event.preventDefault();zoom(1.6);}
        else if(event.key==="-"){event.preventDefault();zoom(1/1.6);}
        else if(event.key==="Enter"){event.preventDefault();const id=cardAt(c.x,c.y);if(id)onSelect(id);}
      }}/>
    <div className={styles.controls} aria-label="Wall controls">
      <button onClick={()=>zoom(1.6)} aria-label="Zoom in"><Plus size={18}/></button>
      <button onClick={()=>zoom(1/1.6)} aria-label="Zoom out"><Minus size={18}/></button>
      <button onClick={()=>animate(overview(view.current))} aria-label="Return to overview"><Maximize2 size={17}/></button>
    </div>
  </div>;
});
export default WallCamera;

import { ChartNoAxesCombined, Crosshair, Layers3, MousePointer2 } from "lucide-react";

import { PixelArtwork } from "@/components/product-home/PixelArtwork";
import { monotonePath } from "@/components/charts/curve";
import DeviceMockup, { type DeviceData } from "@/components/visuals/DeviceMockup";

function MiniPriceLine({ prices }: { prices: number[] }) {
  if (!prices.length) return <span className="mini-chart-empty">No completed sales</span>;
  const low = Math.min(...prices), high = Math.max(...prices);
  const points = prices.length === 1 ? "M 0 22 L 120 22" : monotonePath(prices.map((p, i) => ({x:i*120/(prices.length-1), y:38-(p-low)/Math.max(1,high-low)*32})));
  return <svg className="mini-price-line" viewBox="0 0 120 44" preserveAspectRatio="none" aria-label="Recorded average sale prices" role="img"><path d={points} fill="none" stroke="#83b4ff" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>;
}

export function ProductVisual({ data }: { data: DeviceData }) {
  const { prices } = data;
  return <div className="product-visual" aria-label="Illustration of the Global Pixel map and collection interface">
    <div className="visual-orbit orbit-a"/><div className="visual-orbit orbit-b"/>
    <div className="visual-desktop">
      <div className="visual-window-bar"><span className="visual-brand-mark"><i/><i/><i/><i/></span><strong>GLOBAL PIXEL</strong><span className="visual-window-tag">Map view</span></div>
      <div className="visual-map"><PixelArtwork/></div>
      <div className="visual-window-footer"><span><Crosshair size={13}/> 1000 × 1000</span><span>Global map</span></div>
    </div>
    <div className="visual-float visual-price"><div><ChartNoAxesCombined size={15}/><strong>Sale history</strong></div><MiniPriceLine prices={prices}/></div>
    <div className="visual-float visual-collection"><span className="visual-icon"><Layers3 size={18}/></span><div><strong>Collection</strong><small>Owned pixels</small></div><div className="visual-swatches"><i/><i/><i/></div></div>
    <div className="visual-float visual-selection"><MousePointer2 size={16}/><span>Pixel selection</span></div>
    <DeviceMockup screen="map" data={data} className="hero-phone"/>
  </div>;
}

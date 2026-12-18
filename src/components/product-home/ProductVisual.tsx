import { ChartNoAxesCombined, Crosshair, Layers3, MousePointer2 } from "lucide-react";

const palette = ["#263b53", "#385877", "#5a86ac", "#72b7c5", "#9bd5c3", "#9d9bdc", "#e7a9c5"];
function pixelTone(x: number, y: number) {
  const wave = Math.sin(x * .23 + y * .13) + Math.cos(y * .31 - x * .11) + Math.sin((x + y) * .17);
  if (wave < -.65) return 0;
  if (wave < .1) return 1;
  if (wave < .7) return 2;
  if (wave < 1.25) return 3;
  if (wave < 1.8) return 4;
  if (wave < 2.3) return 5;
  return 6;
}

export function PixelArtwork({ compact = false }: { compact?: boolean }) {
  const columns = compact ? 16 : 34;
  const rows = compact ? 13 : 25;
  return <div className={`pixel-art-grid ${compact ? "compact" : ""}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0,1fr))` }} aria-hidden="true">
    {Array.from({ length: columns * rows }, (_, i) => <i key={i} style={{ backgroundColor: palette[pixelTone(i % columns, Math.floor(i / columns))] }}/>)}
    {!compact && <span className="art-selection"><Crosshair size={15}/></span>}
  </div>;
}

function MiniPriceLine({ prices }: { prices: number[] }) {
  if (!prices.length) return <span className="mini-chart-empty">No completed sales</span>;
  const low = Math.min(...prices), high = Math.max(...prices);
  const points = prices.length === 1 ? "0,22 120,22" : prices.map((p, i) => `${i * 120 / (prices.length-1)},${38 - (p-low) / Math.max(1,high-low)*32}`).join(" ");
  return <svg className="mini-price-line" viewBox="0 0 120 44" preserveAspectRatio="none" aria-label="Recorded average sale prices" role="img"><polyline points={points} fill="none" stroke="#83b4ff" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>;
}

export function ProductVisual({ prices }: { prices: number[] }) {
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
  </div>;
}

export function DeviceVisuals({ prices }: { prices: number[] }) {
  return <div className="device-visuals" aria-label="Illustrated mobile map and collection screens">
    <div className="device-frame device-map"><div className="device-camera"/><div className="device-content"><small>GLOBAL PIXEL</small><strong>Map</strong><PixelArtwork compact/><div className="device-detail"><Crosshair size={15}/> Pixel selection</div></div></div>
    <div className="device-frame device-collection"><div className="device-camera"/><div className="device-content"><small>GLOBAL PIXEL</small><strong>Collection</strong><div className="device-swatches">{Array.from({length: 12}, (_, i) => <i key={i} style={{backgroundColor: palette[(i*3+2)%palette.length]}}/>)}</div><div className="device-detail"><Layers3 size={15}/> Owned pixels</div></div></div>
    <div className="device-frame device-history"><div className="device-camera"/><div className="device-content"><small>GLOBAL PIXEL</small><strong>History</strong><MiniPriceLine prices={prices}/><div className="device-detail"><ChartNoAxesCombined size={15}/> Sales</div></div></div>
  </div>;
}

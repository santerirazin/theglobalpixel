import { Crosshair } from "lucide-react";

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

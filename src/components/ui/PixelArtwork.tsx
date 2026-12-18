export default function PixelArtwork({ variant = 0, label = "Illustrative pixel composition" }: { variant?: number; label?: string }) {
  const palettes = [
    ["#131b27", "#293c54", "#91aeca", "#e8b8d0", "#a8d9c0"],
    ["#151a25", "#31304b", "#8e8bc5", "#c5b8ee", "#a9c9f5"],
    ["#131c20", "#27433e", "#77aa91", "#a8d9c0", "#e8b8d0"],
  ][variant % 3];
  const cells = Array.from({ length: 400 }, (_, index) => {
    const x = index % 20; const y = Math.floor(index / 20);
    const dx = x - 9.5; const dy = y - 9.5;
    const ring = Math.abs(Math.sqrt(dx * dx + dy * dy) - (4 + variant * 0.6));
    const stroke = x === 9 || y === 10 || (x + y + variant) % 17 === 0;
    const fill = ring < 1.5 ? 4 : ring < 2.8 && stroke ? 3 : stroke ? 2 : (x * 7 + y * 11 + variant * 3) % 19 === 0 ? 1 : 0;
    return <i key={index} style={{ backgroundColor: palettes[fill] }} />;
  });
  return <div className="pixel-artwork" role="img" aria-label={label}>{cells}</div>;
}

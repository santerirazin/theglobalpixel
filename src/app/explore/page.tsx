import PixelMap from "@/components/pixel-map/PixelMap";
import {Suspense} from "react";

export const metadata = {title: "Map — The Global Pixel"};

export default function ExplorePage() {
  return <main className="explore-page"><Suspense fallback={<p className="tgp-route-fallback">Loading map…</p>}><PixelMap/></Suspense></main>;
}

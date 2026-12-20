import {Suspense} from "react";
import PixelMap from "@/components/pixel-map/PixelMap";

export const metadata = {title: "Map — The Global Pixel"};

export default function Home() {
  return <main className="explore-page"><Suspense fallback={null}><PixelMap mapOnly/></Suspense></main>;
}

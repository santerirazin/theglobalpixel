import PixelMap from "@/components/pixel-map/PixelMap";
import Link from "next/link";

export const metadata = { title: "Explore the Universe — The Global Pixel" };

export default function ExplorePage() {
  return <main className="explore-page"><div className="explore-shell explore-back"><Link className="back-link" href="/">← The Global Pixel</Link></div><PixelMap /></main>;
}

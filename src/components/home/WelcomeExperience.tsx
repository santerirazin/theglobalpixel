import Link from "next/link";
import { ArrowRight } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import PixelGlassArtwork from "@/components/visuals/PixelGlassArtwork";

export default function WelcomeExperience() {
  return <main className="welcome-experience">
    <div className="welcome-brand"><BrandMark/><span>THE GLOBAL PIXEL</span></div>
    <div className="welcome-content">
      <div className="welcome-copy">
        <div className="welcome-index"><span/> DIGITAL OWNERSHIP</div>
        <h1>The Global Pixel.</h1>
        <p>A global marketplace for one million unique pixels.</p>
        <Link className="welcome-cta" href="/account-access?mode=signup">Get started <ArrowRight size={19}/></Link>
      </div>
      <div className="welcome-art"><PixelGlassArtwork/><div className="art-label"><span>THE PIXEL UNIVERSE</span><strong>1,000 × 1,000</strong></div></div>
    </div>
    <div className="welcome-bottom"><span>THE GLOBAL PIXEL</span><span>Digital ownership platform</span></div>
  </main>;
}
import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, Layers3, Smartphone } from "lucide-react";

export default function WelcomeExperience() {
  return <main className="welcome-page">
    <header><Link className="wordmark" href="/"><span className="mark"><i/><i/><i/><i/></span> THE GLOBAL PIXEL</Link><Link className="button" href="/account-access">Sign in</Link></header>
    <section className="welcome-hero">
      <div><div className="section-label">THE GLOBAL PIXEL</div><h1>Own a piece of the pixel market.</h1>
      <p>Explore a million unique pixels, build your collection and follow prices in one place. Start with demo credits.</p>
      <div className="welcome-actions"><Link className="button" href="/account-access?mode=signup">Start investing <ArrowRight size={18}/></Link><Link className="welcome-secondary" href="/account-access">Sign in</Link></div></div>
      <div className="welcome-visual" aria-label="Illustration of the pixel application">
        <div className="welcome-screen"><small>THE GLOBAL PIXEL</small><strong>Collection</strong><div className="welcome-grid">{Array.from({length: 80}, (_, i) => <i key={i}/>)}</div></div>
        <div className="welcome-phone"><Smartphone size={20}/><strong>Pixel price</strong><ChartNoAxesCombined size={54}/><small>Demo market</small></div>
      </div>
    </section>
    <section className="welcome-features"><article><Layers3/><h2>Explore pixels</h2><p>Find coordinates on the shared map.</p></article><article><ChartNoAxesCombined/><h2>Follow prices</h2><p>See current offers and track market activity.</p></article></section>
    <footer className="welcome-footer">The Global Pixel · Demo credits only. Resale and profit are not guaranteed.</footer>
  </main>;
}



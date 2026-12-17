import { ArrowDownRight, ArrowRight, ArrowUpRight, Compass, Globe2, Layers3, MoveUpRight } from "lucide-react";
import Link from "next/link";
import AccountNav from "@/components/navigation/AccountNav";

const grid = Array.from({ length: 324 }, (_, i) => {
  const x = i % 18;
  const y = Math.floor(i / 18);
  const near = Math.abs(x - 8.5) + Math.abs(y - 8.5);
  const band = (x * 7 + y * 11) % 13;
  return { i, tone: near < 5 ? "bright" : near < 9 && band < 8 ? "mid" : band < 2 ? "faint" : "" };
});

function Wordmark() {
  return <a className="wordmark" href="#top" aria-label="The Global Pixel home"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></a>;
}

export default function Home() {
  return (
    <main id="top">
      <header className="site-header shell">
        <Wordmark />
        <nav className="desktop-nav" aria-label="Main navigation">
          <Link className="active" href="/marketplace">Marketplace</Link><Link href="/explore">Explore</Link><Link href="/profile">Portfolio</Link><Link href="/marketplace#activity">Activity</Link>
        </nav>
        <AccountNav />
      </header>

      <section className="hero shell" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> A GLOBAL MARKETPLACE FOR DIGITAL OWNERSHIP</div>
          <h1 id="hero-title">Own a piece of<br />the digital <span>universe.</span></h1>
          <p className="hero-intro">Discover, collect and trade unique pixels in a global digital marketplace.</p>
          <div className="hero-actions"><Link className="button" href="/explore">Explore the map <ArrowRight size={16} /></Link><a className="text-link" href="#marketplace">Explore marketplace <ArrowUpRight size={15} /></a></div>
          <div className="hero-note"><span className="note-line" />A finite universe of 1,000,000 unique digital assets</div>
        </div>
        <div className="universe-card" id="explore" aria-label="Illustrative preview of the pixel universe">
          <div className="map-top"><div><div className="map-kicker">THE UNIVERSE</div><div className="map-title">A world of your own</div></div><div className="map-coordinate">1000 × 1000 <span>PX</span></div></div>
          <div className="pixel-field" aria-hidden="true"><div className="map-grid">{grid.map(({ i, tone }) => <i key={i} className={tone} />)}</div><div className="map-crosshair"><span /><span /></div></div>
          <div className="map-bottom"><span><i className="legend-dot" />Digital universe preview</span><span className="map-zoom">100% <span>·</span> 1,000,000 pixels</span></div>
          <div className="map-orbit orbit-one" /><div className="map-orbit orbit-two" />
        </div>
      </section>

      <section className="market-strip shell" id="marketplace" aria-label="Marketplace overview">
        <div className="section-label">MARKET OVERVIEW <span className="label-rule" /></div>
        <div className="metrics">
          <article className="metric"><span className="metric-name">Total supply</span><strong className="financial-data">1,000,000</strong><span className="metric-foot">Unique pixels</span></article>
          <article className="metric"><span className="metric-name">Open for purchase</span><strong className="financial-data">Marketplace</strong><span className="metric-foot">See current inventory and listings</span></article>
          <article className="metric"><span className="metric-name">Owned pixels</span><strong className="financial-data">Live data</strong><span className="metric-foot">Ownership changes as verified trades complete</span></article>
          <article className="metric"><span className="metric-name">Latest verified sale</span><strong className="financial-data unavailable">See activity</strong><span className="metric-foot">Only completed sales are recorded</span></article>
        </div>
      </section>

      <section className="activity-section shell" id="activity">
        <div className="section-heading"><div><div className="section-label">LIVE MARKET <span className="label-rule" /></div><h2>Activity, as it happens.</h2></div><Link className="text-link muted-link" href="/marketplace#activity">View verified sales <ArrowRight size={15} /></Link></div>
        <div className="empty-activity"><div className="activity-icon"><Globe2 size={20} strokeWidth={1.4} /></div><div><h3>Transparent transaction history</h3><p>Explore completed sales and active asking prices in the marketplace.</p></div><span className="empty-state-tag">DEMO CREDITS ONLY</span></div>
      </section>

      <section className="how-section shell" id="portfolio">
        <div className="how-heading"><div className="section-label">A NEW KIND OF OWNERSHIP <span className="label-rule" /></div><h2>Find your place<br />in the bigger picture.</h2><p>One million coordinates. One shared digital universe. Discover a pixel, make it yours, and see its place on the map.</p></div>
        <div className="steps"><article className="step"><span className="step-number">01</span><div className="step-icon"><Compass size={18} /></div><h3>Explore</h3><p>Navigate a finite world of unique digital pixels.</p><ArrowDownRight className="step-arrow" size={17} /></article><article className="step"><span className="step-number">02</span><div className="step-icon"><Layers3 size={18} /></div><h3>Collect</h3><p>Choose coordinates and build a collection that is yours.</p><ArrowDownRight className="step-arrow" size={17} /></article><article className="step"><span className="step-number">03</span><div className="step-icon"><MoveUpRight size={18} /></div><h3>Trade</h3><p>List owned pixels and exchange them in the marketplace.</p><span className="step-demo">DEMO CREDITS ONLY</span></article></div>
      </section>

      <section className="cta shell" id="signin"><div><div className="section-label">YOUR COORDINATES ARE WAITING <span className="label-rule" /></div><h2>Start with a single pixel.</h2></div><Link className="button" href="/explore">Explore the universe <ArrowRight size={16} /></Link></section>
      <footer className="footer shell"><Wordmark /><span>© 2026 The Global Pixel</span><span className="footer-disclaimer">Demo marketplace · Test credits only</span><a href="#top">Back to top ↑</a></footer>
    </main>
  );
}

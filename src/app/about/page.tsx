import Link from "next/link";
import { ArrowRight, ArrowUpRight, Layers3, ShieldCheck, TrendingUp } from "lucide-react";
import AccountNav from "@/components/navigation/AccountNav";

export const metadata = { title: "About — The Global Pixel" };

export default function AboutPage() {
  return <main className="document-page">
    <header className="profile-header marketplace-header shell">
      <Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link>
      <nav className="market-nav"><Link href="/explore">Map</Link><Link href="/marketplace">Marketplace</Link><AccountNav /></nav>
    </header>
    <article className="document-shell about-guide">
      <div className="section-label">ABOUT THE PROJECT <span className="label-rule" /></div>
      <h1>A shared map of<br /><span>one million pixels.</span></h1>
      <p className="document-lede">The Global Pixel is an experimental digital marketplace built around a permanent, numbered map. Members can explore the map, acquire available pixels with demo credits, and create resale listings. The map is a way to browse digital records. Making pixel art is not the purpose of the platform.</p>

      <div className="about-hero-art">
        <div className="about-investment-mark" aria-hidden="true"><TrendingUp size={48} strokeWidth={1.2} /></div>
        <div><span className="market-overline">A FINITE DIGITAL MARKET</span><strong>1,000,000</strong><small>Coordinates with their own permanent pixel IDs</small></div>
      </div>

      <section className="about-cards" aria-label="Project principles">
        <article className="about-card"><div><Layers3 /></div><h2>Explore the map</h2><p>Browse a million coordinates, search by pixel ID, and inspect current availability, color, and public listing information. Zoom and pan to move across the map.</p><Link href="/explore">Open the map <ArrowUpRight size={14} /></Link></article>
        <article className="about-card"><div><TrendingUp /></div><h2>Understand the market</h2><p>Review completed trades separately from active asking prices. A listing is an offer, not a completed sale, and market activity can be limited or absent.</p><Link href="/statistics">Review statistics <ArrowUpRight size={14} /></Link></article>
        <article className="about-card"><div><ShieldCheck /></div><h2>Consider the risks</h2><p>Demand, resale value, timing, and profit are uncertain. A pixel can remain unsold, and no increase in value or future buyer is promised.</p><Link href="/policies/risk-disclosure">Read the risk disclosure <ArrowUpRight size={14} /></Link></article>
      </section>

      <section className="about-guide-section"><span className="market-overline">01 · THE MAP</span><h2>Every pixel has an address.</h2>
        <p>The map is a 1,000 by 1,000 grid. Each coordinate has a permanent numeric ID, which makes the same location easy to find again. Use the map to pan around, zoom in for detail, or search for a known ID. On a touch screen, drag to move and pinch to zoom.</p>
        <p>Pixel color is a display setting for an owned pixel. It can help an owner distinguish a coordinate on the map, but it does not create an image, change ownership, or give the pixel a separate physical form.</p>
        <Link href="/explore">Explore the map <ArrowRight size={15} /></Link>
      </section>

      <section className="about-market">
        <div><span className="market-overline">02 · BUYING AND SELLING</span><h2>How the demonstration market works.</h2>
          <p>Available pixels can be selected in the marketplace. The current prototype uses demo credits for transactions. A member can also create a listing for a pixel they own and choose an asking price. Another member may accept an active offer, completing a resale under the platform rules.</p>
          <p>A listing does not reserve a buyer or guarantee a sale. Asking prices show what sellers request. Completed trade records show what buyers and sellers actually agreed to in the demo market. Those figures are not a forecast of future results.</p>
          <Link className="button" href="/marketplace">Explore the marketplace <ArrowRight size={15} /></Link>
        </div>
        <div className="about-market-stat"><TrendingUp size={30} /><span>POTENTIAL PROFIT</span><strong>Never guaranteed</strong><small>Listings can remain open without a buyer.</small></div>
      </section>

      <section className="about-guide-section"><span className="market-overline">03 · ACCOUNTS AND RECORDS</span><h2>What the platform records.</h2>
        <p>An account is used to sign in and associate platform activity with a member. The database records pixel availability and ownership, active listings, completed demo trades, and selected account preferences. The map and marketplace use this shared data so changes can appear across sessions.</p>
        <p>Profile details are managed from the account pages. Public marketplace areas may show a username with listings or activity. Private account settings and wallet records have separate access rules. Review the privacy policy for details about data handling.</p>
        <Link href="/settings">Open account settings <ArrowRight size={15} /></Link>
      </section>

      <section className="about-scope"><ShieldCheck /><div><h2>What a pixel is, and what it is not</h2><p>A pixel is a digital record inside this platform. It is not land, physical property, company shares, a claim on outside assets, or a guaranteed investment. Demo credits have no cash value and cannot be treated as money. The prototype does not promise that pixels can be exchanged for cash.</p><Link href="/policies">Read platform policies <ArrowUpRight size={14} /></Link></div></section>

      <section className="about-guide-section about-next"><span className="market-overline">04 · BEFORE YOU TAKE PART</span><h2>Start with the rules and the data.</h2>
        <p>Read the marketplace and risk policies before buying or listing a pixel. Check whether a price is an active ask or a completed sale, and remember that a small number of trades may not provide a useful picture of demand. Do not spend money based on demo credits or projected returns.</p>
        <div className="about-guide-links"><Link href="/policies">Platform policies</Link><Link href="/policies/risk-disclosure">Risk disclosure</Link><Link href="/help">Frequently asked questions</Link><Link href="/marketplace">Marketplace</Link></div>
      </section>
      <footer className="market-disclaimer"><Link href="/">Home</Link> · <Link href="/help">FAQ</Link> · <Link href="/policies">Policies</Link></footer>
    </article>
  </main>;
}

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Layers3, ShieldCheck, TrendingUp } from "lucide-react";
import AccountNav from "@/components/navigation/AccountNav";

export const metadata = { title: "About — The Global Pixel" };

export default function AboutPage() {
  return (
    <main className="document-page">
      <header className="profile-header marketplace-header shell">
        <Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link>
        <nav className="market-nav"><Link href="/explore">Map</Link><Link href="/marketplace">Marketplace</Link><AccountNav /></nav>
      </header>
      <div className="document-shell">
        <div className="section-label">ABOUT THE PROJECT <span className="label-rule" /></div>
        <h1>Digital pixels.<br /><span>Potential returns.</span></h1>
        <p className="document-lede">The Global Pixel is a marketplace for buying and reselling digital pixel assets. The goal is to acquire pixels that may become more valuable and could potentially be resold for a profit. The map is a tool for finding assets; creating pictures is not the purpose of this site.</p>

        <div className="about-hero-art">
          <div className="about-investment-mark" aria-hidden="true"><TrendingUp size={48} strokeWidth={1.2} /></div>
          <div><span className="market-overline">A FINITE DIGITAL MARKET</span><strong>1,000,000</strong><small>Unique pixel assets available to discover and trade</small></div>
        </div>

        <section className="about-cards">
          <article className="about-card"><div><Layers3 /></div><h2>Acquire pixel assets</h2><p>Each pixel is a unique digital asset with a permanent coordinate and ownership record. Users can buy available pixels or purchase active resale offers.</p><Link href="/marketplace">View the marketplace <ArrowUpRight size={14} /></Link></article>
          <article className="about-card"><div><TrendingUp /></div><h2>Seek potential returns</h2><p>An owner may list a pixel for more than its purchase cost. If another user completes that purchase, the seller may earn a profit after applicable fees.</p><Link href="/markets">Review market activity <ArrowUpRight size={14} /></Link></article>
          <article className="about-card"><div><ShieldCheck /></div><h2>Understand the risks</h2><p>Demand, resale value, timing, and profit are uncertain. Listings may never sell, and there is no promise that a pixel will appreciate or find a buyer.</p><Link href="/policies/risk-disclosure">Read the risk disclosure <ArrowUpRight size={14} /></Link></article>
        </section>

        <section className="about-market">
          <div><span className="market-overline">HOW THE MARKET WORKS</span><h2>Buy, hold, and resell.</h2>
            <p>There are one million distinct pixels. Members can acquire pixels, then offer them individually or in adjacent bundles at a chosen asking price. A potential return exists only if a completed resale brings in more than the original cost and fees.</p>
            <p>The current marketplace is a demonstration: trades use test credits with no cash value, and credits cannot be deposited or withdrawn. Demo activity does not represent real-world investment performance or establish a real monetary value for pixels.</p>
            <Link className="button" href="/marketplace">Explore pixel listings <ArrowRight size={15} /></Link>
          </div>
          <div className="about-market-stat"><TrendingUp size={30} /><span>POTENTIAL PROFIT</span><strong>Never guaranteed</strong><small>Past or asking prices do not promise future results.</small></div>
        </section>

        <section className="about-scope"><ShieldCheck /><div><h2>What you are acquiring</h2><p>A pixel is a digital record within this platform. It is not land, physical property, company shares, or a claim on assets outside the service. Review the marketplace rules and risk disclosure before trading.</p><Link href="/policies">Read platform policies <ArrowUpRight size={14} /></Link></div></section>
        <footer className="market-disclaimer"><Link href="/">Home</Link> · <Link href="/help">Help</Link> · <Link href="/policies">Policies</Link></footer>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import DeviceShowcase from "@/components/showcase/DeviceShowcase";
import MarketChart from "@/components/markets/MarketChart";
import { useMarketTape } from "@/components/markets/useMarketTape";
import { useMarketOverview } from "@/components/markets/useMarketOverview";

const money = (cents: number | null | undefined) => cents == null ? "—" : new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
const number = (n: number | undefined) => n == null ? "—" : n.toLocaleString("en-US");

export default function ProductHomepage() {
  const {trades,status}=useMarketTape();
  const {summary,averageAsk,portfolio}=useMarketOverview();
  const metrics=[
    ["Lowest active ask",money(summary?.lowest_asking_cents),"Seller asking price"],
    ["Latest executed sale",money(summary?.latest_sale_cents),"Completed trade"],
    ["Average active ask",money(averageAsk),"Seller asking prices"],
    ["Average executed sale",money(summary?.average_sale_cents),"All completed trades"],
    ["Trading volume",money(summary?.total_volume_cents),"Completed trade value"],
    ["Completed transactions",number(summary?.completed_trades),"All time"],
    ["Active listings",number(summary?.active_listings),"Available offers"],
  ];
  return <main className="finance-home finance-container">
    <section className="finance-hero">
      <div className="finance-hero-copy"><span className="finance-kicker"><i/> TGP MARKETPLACE</span>
        <h1>The Global Pixel Market.</h1>
        <p>Explore TGP pricing, market activity and digital asset ownership in one place.</p>
        <div className="finance-actions"><Link className="finance-primary" href="/trade">Explore TGP Market <span>↗</span></Link>
          <Link className="finance-secondary" href="/analytics">View Market Statistics</Link></div>
        <div className="finance-demo-note">Demo marketplace · Test credits have no cash value</div>
        <div className="finance-hero-account"><div><span>Portfolio</span><strong>{portfolio ? `${number(portfolio.owned_pixels)} assets` : "Account access"}</strong></div>
          <Link href="/portfolio">View portfolio ↗</Link></div>
      </div>
      <div className="finance-hero-visual">
        <MarketChart trades={trades} status={status} compact/>
        <div className="hero-visual-cards">
          <div className="hero-data-card"><span>Market activity</span><strong>{number(summary?.completed_trades)}</strong><small>Completed transactions</small></div>
          <Link className="hero-map-card" href="/explore"><span className="hero-map-grid" aria-hidden="true">{Array.from({length:40},(_,i)=><i key={i}/>)}</span><span><strong>Asset explorer</strong><small>Open pixel map ↗</small></span></Link>
        </div>
      </div>
    </section>
    <section className="finance-section"><div className="finance-section-heading"><div><span className="finance-kicker">MARKET DATA</span><h2>Market overview</h2></div><Link href="/analytics">View analytics ↗</Link></div>
      <div className="finance-metrics">{metrics.map(([label,value,note])=><article key={label}><span>{label}</span><strong>{value}</strong><small>{note}</small></article>)}</div>
    </section>
    <section className="finance-section"><div className="finance-section-heading"><div><span className="finance-kicker">PRICE HISTORY</span><h2>Market performance</h2></div></div>
      <MarketChart trades={trades} status={status}/>
    </section>
    <section className="finance-section"><div className="finance-section-heading"><div><span className="finance-kicker">COMPLETED TRADES</span><h2>Recent market activity</h2></div><Link href="/activity">View activity ↗</Link></div>
      <div className="finance-table-wrap"><table className="finance-table"><thead><tr><th>Asset ID</th><th>Executed price</th><th>Time (UTC)</th></tr></thead>
      <tbody>{trades.length ? trades.slice(-8).reverse().map(t=><tr key={t.id}><td>#{String(t.pixel_id).padStart(6,"0")}</td><td>{money(t.price_cents)}</td><td>{new Date(t.created_at).toLocaleString("en-US",{timeZone:"UTC"})}</td></tr>) :
      <tr><td colSpan={3}>{status==="loading"?"Loading activity…":status==="unavailable"?"Market activity unavailable.":"No completed trades yet."}</td></tr>}</tbody></table></div>
    </section>
    {portfolio && <section className="finance-section"><div className="finance-section-heading"><div><span className="finance-kicker">YOUR ACCOUNT</span><h2>Portfolio snapshot</h2></div><Link href="/portfolio">Open portfolio ↗</Link></div>
      <div className="finance-metrics"><article><span>Assets owned</span><strong>{number(portfolio.owned_pixels)}</strong></article><article><span>Historical purchase cost</span><strong>{money(portfolio.total_purchase_cost_cents)}</strong></article></div></section>}
    <DeviceShowcase trades={trades} summary={summary} portfolio={portfolio}/>
    <section className="finance-final"><div><span className="finance-kicker">MARKET ACCESS</span><h2>Explore the TGP marketplace</h2><p>Review listings and trading activity. Prices can fall and resale is uncertain.</p></div><Link className="finance-primary" href="/marketplace">View markets ↗</Link></section>
    <footer className="finance-footer"><strong>THE GLOBAL PIXEL</strong><nav aria-label="Resources"><Link href="/about">About TGP</Link><Link href="/help">Help</Link><Link href="/policies">Policies</Link><Link href="/policies/risk-disclosure">Risk disclosure</Link></nav><small>Demo credits only. No cash deposits or withdrawals. Returns and liquidity are not guaranteed.</small></footer>

  </main>;
}

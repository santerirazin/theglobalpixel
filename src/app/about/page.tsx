import Link from "next/link";

export const metadata = { title:"About TGP — The Global Pixel" };
export default function AboutPage() {
  return <main className="finance-container finance-page finance-document">
    <header className="finance-page-head"><span className="finance-kicker">ABOUT TGP</span><h1>The TGP market</h1>
      <p>The Global Pixel is a digital asset marketplace for acquiring, holding and reselling individual TGP assets.</p></header>
    <section className="market-chart"><h2>How the market works</h2><p>Each asset has a permanent ID and coordinate. Owners can list an asset at an asking price. A sale is recorded only when another member completes the purchase.</p>
      <p>The Asset Explorer helps locate individual records. Market prices, completed transactions and portfolio history are the primary measures shown here.</p>
      <Link className="finance-secondary" href="/marketplace">Explore markets</Link></section>
    <section className="market-chart"><h2>Demo trading and fees</h2><p>Trading currently uses test credits with no cash value. Deposits, withdrawals, real-money settlement and seller payouts are unavailable. A 3% fee is deducted from completed secondary sales, and the remaining amount is credited to the seller in demo credits.</p>
      <p>Real-money trading would require payment processing, settlement and payout systems, plus appropriate legal and regulatory review in the jurisdictions served.</p></section>
    <section className="market-chart"><h2>Risk disclosure</h2><p>Prices may fall, buyers may be unavailable, and a listing may never sell. An asking price is not a completed sale or a guaranteed portfolio value. Real-money trading, if introduced, could involve loss of money.</p>
      <Link className="finance-secondary" href="/policies/risk-disclosure">Read risk disclosure</Link></section>
  </main>;
}

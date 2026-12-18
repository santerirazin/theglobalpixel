import Link from "next/link";

export const metadata = { title:"Help — The Global Pixel" };
export default function HelpPage() {
  return <main className="finance-container finance-page finance-document">
    <header className="finance-page-head"><span className="finance-kicker">SUPPORT</span><h1>Market guide</h1><p>Learn how to use the TGP demo marketplace.</p></header>
    <section className="market-chart"><h2>Getting started</h2><ol><li>Create an account and claim demo credits in Markets.</li><li>Use Asset Explorer to find an available asset or browse active listings.</li><li>Review the asking price before buying. Completed purchases appear in Portfolio.</li><li>To sell, list an owned asset in Markets. Each listing covers one asset.</li></ol></section>
    <section className="market-chart"><h2>Reading market data</h2><p>Candles show the first, highest, lowest and last executed price in each interval. Volume is the sum of completed trade prices in demo credits. Active asking prices are reported separately.</p>
      <Link className="finance-secondary" href="/analytics">View analytics</Link></section>
    <section className="market-chart"><h2>Fees and risks</h2><p>Secondary sales deduct a 3% fee. Prices can fall and resale is not guaranteed. Demo credits cannot be withdrawn or exchanged for cash.</p>
      <Link className="finance-secondary" href="/policies">Read platform policies</Link></section>
  </main>;
}

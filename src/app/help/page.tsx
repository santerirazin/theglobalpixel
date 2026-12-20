import Link from "next/link";
import { ArrowRight, CircleHelp } from "lucide-react";

export const metadata = { title: "Frequently asked questions — The Global Pixel" };

const questions = [
  { section: "Getting started", items: [
    ["What is The Global Pixel?", "It is an experimental digital marketplace built around a shared map of one million numbered pixels. Members can explore the map, use demo credits to acquire available pixels, and create resale listings. The product is about digital marketplace activity, not making pictures."],
    ["Do I need an account?", "Yes. Sign in or create an account to use account features such as purchasing, listing, managing your profile, and viewing your collection. Public map and market information can be browsed without managing an account."],
    ["How do I get started?", "Open the map to explore coordinates, then visit the marketplace to review available pixels and demo balance. Read the platform rules and risk disclosure before you take part. The product tutorial is available from the home page."],
    ["What is a pixel ID?", "Every location in the 1,000 by 1,000 map has a permanent numeric ID. Search by that number to move to a specific pixel and inspect its current status."],
  ]},
  { section: "Map and pixels", items: [
    ["How do I move around the map?", "Drag to pan. Use the wheel or the map controls to zoom on desktop. On touch devices, drag with one finger and pinch with two fingers. Search by pixel ID when you already know the coordinate you want."],
    ["What do the map colors mean?", "A pixel's color is a visual setting associated with that pixel. It can help you identify your own pixels on the map. Color does not change the pixel ID, ownership record, listing price, or sale status."],
    ["Can I make artwork with the map?", "The map displays individual colored pixels, but creating pictures is not the purpose of this platform. The project is focused on exploring digital pixel records and a demonstration resale marketplace."],
    ["Why does a pixel show as listed?", "It has an active resale offer. The asking price is what the seller is requesting. It remains an offer until a buyer completes the transaction, and it can be canceled by the seller while it is active."],
  ]},
  { section: "Buying and selling", items: [
    ["Are purchases made with real money?", "No. The current marketplace is a prototype and uses demo credits. Demo credits have no cash value and cannot be deposited or withdrawn. The site does not collect real money for pixel trades."],
    ["How do I buy a pixel?", "Open Marketplace, review your demo balance, choose an available pixel or an active resale offer, and review the confirmation before submitting. If the purchase completes, the platform updates the ownership record and the related demo transaction."],
    ["Can I buy a pixel that is already owned?", "An owned pixel can only be acquired through an active resale offer. If its owner has not listed it, it is not available for purchase through the marketplace."],
    ["How do I list one of my pixels?", "Open Marketplace, choose the sell flow, select a pixel from your collection or enter its ID, set an asking price, and review the listing details before submitting. You can cancel an active listing from your marketplace or collection controls."],
    ["Does an asking price mean a sale happened?", "No. An asking price is an open offer. Completed sales are recorded separately and appear in market activity when the database has verified transaction data."],
    ["Are there marketplace fees?", "The prototype applies a 3% fee to secondary-market sales according to its current demo rules. Fees and balances are represented in demo credits only. Review the confirmation and the marketplace policies for details before submitting."],
    ["Can I withdraw or transfer demo credits?", "No. Demo credits are for testing the platform flow. They cannot be withdrawn, exchanged for cash, or transferred outside the service."],
  ]},
  { section: "Ownership, accounts, and data", items: [
    ["Where can I see my pixels?", "Open Collection or Portfolio after signing in. These areas show pixels associated with your account, along with available listing and purchase information."],
    ["Can I change the color of a pixel I own?", "Yes. Select one of your owned pixels on the map and use its color controls. The saved color is associated with that pixel and appears on the shared map."],
    ["Why did my purchase or listing fail?", "A pixel may have changed status while you were reviewing it, your demo balance may be too low, or the database may be unavailable. Refresh the page and check the current status and balance before trying again. Do not repeatedly submit a request that is still processing."],
    ["What account information is public?", "Some public activity can display your username with a listing or transaction. Private account settings and wallet records have separate access controls. See the privacy policy for the current data details."],
    ["How do I update my profile or password?", "Use Settings or the account menu to manage supported profile and sign-in options. Password reset is available from the sign-in flow if you cannot access your account."],
    ["How can I delete my account?", "Use the account deletion control in Settings and review its confirmation carefully. Account deletion can remove associated account data and may not be reversible."],
  ]},
  { section: "Risk and support", items: [
    ["Can pixels increase in value?", "A future buyer may offer more than an earlier purchase price, but this is uncertain. Demand can be low, a listing may never sell, and there is no promise of profit or appreciation."],
    ["Are pixels physical property or company shares?", "No. A pixel is a digital record inside this platform. It is not land, physical property, company shares, or a claim on assets outside the service."],
    ["Where can I read the rules?", "Use the Policies page for platform terms, privacy information, and risk disclosures. Read those materials before using marketplace features."],
    ["Where can I report a problem?", "Use the project contact and support information available from the site and repository. When reporting an issue, describe the page, the action you took, and the message shown. Do not include your password or private account credentials."],
  ]},
];

export default function HelpPage() {
  return <main className="document-page">
    <header className="profile-header marketplace-header shell">
      <Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link>
      <nav className="market-nav"><Link href="/explore">Map</Link><Link href="/marketplace">Marketplace</Link><Link href="/settings">Settings</Link></nav>
    </header>
    <article className="document-shell faq-guide">
      <div className="section-label">HELP & LEARNING <span className="label-rule" /></div>
      <h1>Frequently asked<br /><span>questions.</span></h1>
      <p className="document-lede">A practical guide to the map, pixel ownership, demo marketplace, accounts, and the limits of this experimental platform. Demo credits have no cash value, and no resale or profit is guaranteed.</p>
      <Link className="help-tutorial-card" href="#getting-started"><span className="help-tutorial-art"><CircleHelp size={27} /></span><span><strong>Browse the complete FAQ</strong><small>Answers grouped by topic</small></span><ArrowRight size={17} /></Link>
      <nav className="faq-index" aria-label="FAQ topics">{questions.map(group=><a key={group.section} href={`#${group.section.toLowerCase().replaceAll(" ", "-")}`}>{group.section}</a>)}</nav>
      {questions.map(group=><section className="faq-group" id={group.section.toLowerCase().replaceAll(" ", "-")} key={group.section}>
        <h2>{group.section}</h2>
        <div className="faq-list">{group.items.map(([question,answer])=><details key={question}>
          <summary>{question}</summary><p>{answer}</p>
        </details>)}</div>
      </section>)}
      <div className="help-links"><Link href="/about">About the project</Link><Link href="/policies">Platform policies</Link><Link href="/policies/risk-disclosure">Risk disclosure</Link><Link href="/marketplace">Marketplace</Link></div>
    </article>
  </main>;
}

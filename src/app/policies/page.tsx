import Link from "next/link";
import { policies } from "@/lib/policies";

export const metadata = { title: "Policies — The Global Pixel" };

export default function PoliciesPage() {
  return <main className="document-page"><header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/about">About</Link><Link href="/settings">Settings</Link></nav></header><div className="document-shell"><div className="section-label">POLICIES <span className="label-rule" /></div><h1>Platform policies</h1><p className="document-lede">Plain-language information about the current demo service. These pages are kept separate so the product team can update them individually.</p><div className="policy-list">{Object.entries(policies).map(([slug, policy]) => <Link className="policy-link" key={slug} href={`/policies/${slug}`}><span><strong>{policy.title}</strong><small>{policy.summary}</small></span><span aria-hidden="true">→</span></Link>)}</div><p className="policy-note">These pages describe the current product behavior. They are not a statement of legal compliance or a substitute for jurisdiction-specific professional review.</p><footer className="market-disclaimer"><Link href="/">Home</Link> · <Link href="/about">About</Link> · <Link href="/help">Help</Link></footer></div></main>;
}

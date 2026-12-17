import Link from "next/link";
import { notFound } from "next/navigation";
import { policies, type PolicySlug } from "@/lib/policies";

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export const dynamicParams = false;

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(slug in policies)) notFound();
  const policy = policies[slug as PolicySlug];
  return <main className="document-page"><header className="profile-header marketplace-header shell"><Link className="wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><nav className="market-nav"><Link href="/policies">All policies</Link><Link href="/settings">Settings</Link></nav></header><article className="document-shell policy-document"><Link className="back-link" href="/policies">← All policies</Link><div className="section-label">POLICIES <span className="label-rule" /></div><h1>{policy.title}</h1><p className="document-lede">{policy.summary}</p>{policy.sections.map(([heading, text]) => <section key={heading}><h2>{heading}</h2><p>{text}</p></section>)}<p className="policy-note">Last updated December 2026 · Current product information. Update this content before changing the service or its data practices.</p></article></main>;
}

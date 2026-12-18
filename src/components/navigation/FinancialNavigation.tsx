"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountNav from "@/components/navigation/AccountNav";

const links = [
  ["/","Overview"], ["/marketplace","Markets"], ["/marketplace#trade","Trade"],
  ["/portfolio","Portfolio"], ["/analytics","Analytics"], ["/explore","Asset Explorer"],
];
export default function FinancialNavigation({ signedIn }: { signedIn: boolean }) {
  const path=usePathname().replace(/\/$/,"") || "/";
  return <header className="finance-nav"><div className="finance-nav-inner">
    <Link href="/" className="finance-brand"><span className="finance-brand-mark" aria-hidden="true"><i/><i/><i/></span><strong>THE GLOBAL PIXEL</strong></Link>
    <nav className="finance-nav-links" aria-label="Main navigation">
      {links.map(([href,label]) => <Link key={label} href={href} aria-current={path===href?"page":undefined}>{label}</Link>)}
    </nav>
    <div className="finance-nav-account">{signedIn ? <AccountNav/> : <><Link href="/account-access">Sign in</Link><Link className="finance-nav-cta" href="/account-access?mode=signup">Create account</Link></>}</div>
  </div></header>;
}

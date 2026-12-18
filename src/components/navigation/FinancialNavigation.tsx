"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import AccountNav from "@/components/navigation/AccountNav";
import BrandMark from "@/components/ui/BrandMark";

const primary=[["/","Overview"],["/explore","Map"],["/portfolio","Portfolio"]];
const more=[["/marketplace","Marketplace"],["/trade","Trade"],["/analytics","Analytics"],["/activity","Activity"],["/about","About"],["/help","Help"],["/policies","Policies"]];
export default function FinancialNavigation({ signedIn }: { signedIn:boolean }) {
  const path=(usePathname()??"/").replace(/\/$/,"")||"/";
  return <header className="finance-nav"><div className="finance-nav-inner">
    <Link href="/" className="finance-brand"><BrandMark className="brand-mark"/><strong>THE GLOBAL PIXEL</strong></Link>
    <nav className="finance-nav-links" aria-label="Main navigation">
      {primary.map(([href,label])=><Link key={href} href={href} aria-current={path===href?"page":undefined}>{label}</Link>)}
      <details className="more-menu"><summary>More <ChevronDown size={14}/></summary><div>
        {more.map(([href,label])=><Link key={href} href={href} aria-current={path===href?"page":undefined} onClick={e=>e.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link>)}
      </div></details>
    </nav>
    <div className="finance-nav-account">{signedIn?<AccountNav/>:<Link href="/account-access">Sign in</Link>}</div>
  </div></header>;
}
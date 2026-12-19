"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";

export default function PublicNavigation() {
  const { theme, setTheme } = useTheme();
  const pathname=(usePathname()??"/").replace(/\/$/,"")||"/";
  const links=[["/","Home"],["/explore","Map"],["/marketplace","Marketplace"],["/statistics","Statistics"]];
  return <header className="public-nav">
    <div className="public-nav-inner">
      <Link href="/" className="product-wordmark" aria-label="The Global Pixel"><span className="product-mark"><i/><i/><i/><i/></span><span className="public-brand-full">THE GLOBAL PIXEL</span><span className="public-brand-short" aria-hidden="true">GLOBAL PIXEL</span></Link>
      <nav aria-label="Public navigation">{links.map(([href,label])=><Link key={href} href={href} aria-current={pathname===href?"page":undefined}>{label}</Link>)}
        <details className="public-more"><summary>More</summary><div>{[["/statistics","Statistics"],["/about","About"],["/help","Help"],["/policies","Policies"]].map(([href,label])=><Link className={href==="/statistics"?"public-more-statistics":undefined} key={href} href={href} onClick={(event)=>event.currentTarget.closest("details")?.removeAttribute("open")}>{label}</Link>)}</div></details>
      </nav>
      <div className="public-nav-actions"><button className="public-theme" aria-label="Toggle color theme" onClick={() => setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light")}>{theme === "system" ? <Monitor size={18}/> : theme === "light" ? <Moon size={18}/> : <Sun size={18}/>}</button>
        <Link className="public-signin" href="/account-access">Sign in</Link><Link className="product-primary public-start" href="/account-access?mode=signup">Get started</Link></div>
    </div>
  </header>;
}

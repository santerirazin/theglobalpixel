"use client";

import Link from "next/link";
import {usePathname} from "next/navigation";
import {Moon, Sun} from "lucide-react";
import AccountNav from "@/components/navigation/AccountNav";
import {useTheme} from "@/components/theme/ThemeProvider";

export default function PlatformNavigation() {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  const {setTheme} = useTheme();
  const mapActive = path === "/" || path === "/explore";
  return <header className="tgp-header">
    <div className="tgp-header-inner">
      <Link href="/" className="tgp-brand" aria-label="The Global Pixel map"><span className="mark" aria-hidden="true"><i/><i/><i/><i/></span><span>THE GLOBAL PIXEL</span></Link>
      <nav className="tgp-primary-nav" aria-label="Primary navigation">
        <Link href="/explore" aria-current={mapActive ? "page" : undefined}>Map</Link>
        <Link href="/marketplace" aria-current={path === "/marketplace" ? "page" : undefined}>Marketplace</Link>
      </nav>
      <div className="tgp-header-actions">
        <button type="button" className="tgp-theme-toggle" aria-label="Toggle light and dark theme" onClick={()=>setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light")}>
          <Sun className="theme-sun" size={18}/><Moon className="theme-moon" size={18}/>
        </button>
        <AccountNav/>
      </div>
    </div>
  </header>;
}
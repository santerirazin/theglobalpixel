"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";
import Link from "next/link";
import {ShoppingCart} from "lucide-react";

export default function PlatformExperience({children}: {children: ReactNode}) {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  if (path === "/") return <><div className="platform-content tgp-content">{children}</div>
    <Link href="/marketplace" className="map-only-market-link" aria-label="Marketplace"><ShoppingCart size={20}/></Link></>;
  if (["/account-access", "/reset-password", "/auth/callback"].includes(path)) {
    return <div className="public-content">{children}</div>;
  }
  return <><PlatformNavigation/><div className="platform-content tgp-content">{children}</div></>;
}

"use client";

import {usePathname} from "next/navigation";
import type {ReactNode} from "react";
import PlatformNavigation from "@/components/navigation/PlatformNavigation";

export default function PlatformExperience({children}: {children: ReactNode}) {
  const path = (usePathname() ?? "/").replace(/\/$/, "") || "/";
  if (["/account-access", "/reset-password", "/auth/callback"].includes(path)) {
    return <div className="public-content">{children}</div>;
  }
  return <><PlatformNavigation/><div className="platform-content tgp-content">{children}</div></>;
}
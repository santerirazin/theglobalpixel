import { Suspense } from "react";
import Link from "next/link";
import AuthForm from "@/components/auth/AuthForm";

export const metadata = { title: "Account access — The Global Pixel" };

export default function AccountAccessPage() {
  return <main className="auth-page"><Link className="wordmark auth-wordmark" href="/welcome"><span className="mark" aria-hidden="true"><i/><i/><i/><i/></span><span>THE GLOBAL PIXEL</span></Link><Suspense><AuthForm /></Suspense><Link className="auth-back" href="/welcome">← Back to introduction</Link></main>;
}

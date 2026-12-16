import type { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in — The Global Pixel" };

export default function SignInPage() {
  return <main className="auth-page"><Link className="wordmark auth-wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><AuthForm /><Link className="auth-back" href="/">← Back to home</Link></main>;
}

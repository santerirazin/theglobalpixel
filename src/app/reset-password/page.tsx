import type { Metadata } from "next";
import Link from "next/link";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Reset password — The Global Pixel" };

export default function ResetPasswordPage() {
  return <main className="auth-page"><Link className="wordmark auth-wordmark" href="/"><span className="mark" aria-hidden="true"><i /><i /><i /><i /></span><span>THE GLOBAL PIXEL</span></Link><ResetPasswordForm /><Link className="auth-back" href="/signin">← Back to sign in</Link></main>;
}

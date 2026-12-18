import { Suspense } from "react";
import AuthForm from "@/components/auth/AuthForm";
export const metadata = { title:"Sign in — The Global Pixel" };
export default function SignInPage() {
  return <main className="auth-page"><Suspense><AuthForm/></Suspense></main>;
}

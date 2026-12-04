import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";

export const metadata: Metadata = { title: "Create account" };
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const params = await searchParams;
  const initialRole = params.role === "driver" ? "driver" : "owner";
  return <main className="auth-shell"><Link href="/" className="brand auth-brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link><section className="auth-card auth-card-wide"><span className="eyebrow">Join the closed beta</span><h1>Create your account</h1><p className="muted">Owners can request after payment. Drivers require document completion and manual approval.</p><SignupForm initialRole={initialRole} /><div className="auth-links centered"><span>Already registered? <Link href="/login">Sign in</Link></span></div></section></main>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = { title: "Sign in" };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  return <main className="auth-shell"><Link href="/" className="brand auth-brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link><section className="auth-card"><span className="eyebrow">Welcome back</span><h1>Sign in</h1><p className="muted">Manage requests, assignments, safety, and earnings.</p>{params.error && <div className="alert alert-error">The sign-in link or account profile could not be completed.</div>}<LoginForm nextPath={params.next} /><div className="auth-links"><Link href="/forgot-password">Forgot password?</Link><span>New here? <Link href="/signup">Create an account</Link></span></div></section></main>;
}

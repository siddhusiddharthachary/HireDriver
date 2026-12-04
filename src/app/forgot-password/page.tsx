import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
export const metadata: Metadata = { title: "Reset password" };
export default function ForgotPasswordPage() { return <main className="auth-shell"><Link href="/" className="brand auth-brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link><section className="auth-card"><span className="eyebrow">Account recovery</span><h1>Reset password</h1><p className="muted">We will send a secure reset link to the registered email.</p><ForgotPasswordForm /><div className="auth-links centered"><Link href="/login">Back to sign in</Link></div></section></main>; }

import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
export const metadata: Metadata = { title: "Choose new password" };
export default function ResetPasswordPage() { return <main className="auth-shell"><Link href="/" className="brand auth-brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link><section className="auth-card"><span className="eyebrow">Account recovery</span><h1>Choose a new password</h1><ResetPasswordForm /></section></main>; }

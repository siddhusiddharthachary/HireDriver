"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const { error: authError } = await createClient().auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: `${window.location.origin}/auth/callback?next=/reset-password` },
    );
    if (authError) setError(authError.message);
    else setSent(true);
    setLoading(false);
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      {sent && <div className="alert alert-success">Password-reset email sent.</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <label className="field">
        <span>Email</span>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <button className="button button-primary button-full" disabled={loading || sent}>
        {loading ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}

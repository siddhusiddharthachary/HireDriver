"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    const { error: authError } = await createClient().auth.updateUser({ password });
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      <label className="field">
        <span>New password</span>
        <input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
      </label>
      <label className="field">
        <span>Confirm password</span>
        <input type="password" minLength={8} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </label>
      <button className="button button-primary button-full" disabled={loading}>
        {loading ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}

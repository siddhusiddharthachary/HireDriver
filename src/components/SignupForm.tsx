"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizePhone } from "@/lib/utils";

export function SignupForm({ initialRole }: { initialRole: "owner" | "driver" }) {
  const router = useRouter();
  const [role, setRole] = useState<"owner" | "driver">(initialRole);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!agreed) {
      setError("Confirm the closed-beta rules before continuing.");
      return;
    }
    setLoading(true);
    const { data, error: authError } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { full_name: fullName.trim(), phone: normalizePhone(phone), role },
      },
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }
    if (data.session) {
      router.replace("/dashboard");
      router.refresh();
      return;
    }
    setMessage(
      role === "driver"
        ? "Confirm your email, sign in, upload verification documents, and wait for admin approval."
        : "Confirm your email, then sign in to request a driver.",
    );
    setLoading(false);
  }

  return (
    <form className="form-stack" onSubmit={submit}>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <fieldset className="role-picker">
        <legend>I want to</legend>
        <label className={role === "owner" ? "selected" : ""}>
          <input type="radio" name="role" value="owner" checked={role === "owner"} onChange={() => setRole("owner")} />
          <strong>Hire a driver</strong>
          <span>Request a verified driver for your private four-wheeler.</span>
        </label>
        <label className={role === "driver" ? "selected" : ""}>
          <input type="radio" name="role" value="driver" checked={role === "driver"} onChange={() => setRole("driver")} />
          <strong>Drive and earn</strong>
          <span>Upload your LMV licence and complete manual verification.</span>
        </label>
      </fieldset>
      <div className="form-grid two-columns">
        <label className="field">
          <span>Full legal name</span>
          <input required minLength={2} maxLength={100} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" />
        </label>
        <label className="field">
          <span>Phone number</span>
          <input required inputMode="tel" autoComplete="tel" minLength={8} maxLength={16} value={phone} onChange={(event) => setPhone(normalizePhone(event.target.value))} placeholder="9876543210" />
        </label>
      </div>
      <label className="field">
        <span>Email</span>
        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" />
      </label>
      <label className="checkbox-row">
        <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
        <span>
          I understand this is an invite-only beta for private four-wheelers. The owner or an authorised adult must remain in the car, and emergencies must be reported to public emergency services first.
        </span>
      </label>
      <button className="button button-primary button-full" disabled={loading}>
        {loading ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}

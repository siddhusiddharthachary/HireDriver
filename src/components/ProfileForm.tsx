"use client";

import { FormEvent, useState } from "react";
import { apiFetch } from "@/lib/fetcher";
import type { Profile } from "@/lib/types";
import { normalizePhone } from "@/lib/utils";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setMessage("");
    try {
      await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName, phone }),
      });
      setMessage("Profile saved.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the profile.");
    } finally { setLoading(false); }
  }

  return (
    <form className="panel form-stack profile-form" onSubmit={submit}>
      <div><span className="eyebrow">Account</span><h2>Personal details</h2></div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <label className="field"><span>Full name</span><input required minLength={2} maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
      <label className="field"><span>Phone number</span><input required minLength={8} maxLength={16} inputMode="tel" value={phone} onChange={(event) => setPhone(normalizePhone(event.target.value))} /></label>
      <div className="readonly-grid">
        <div><span>Role</span><strong>{profile.role}</strong></div>
        <div><span>Approval</span><strong>{profile.approvalStatus}</strong></div>
      </div>
      {profile.suspensionReason && <div className="alert alert-error">{profile.suspensionReason}</div>}
      <button className="button button-primary" disabled={loading}>{loading ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

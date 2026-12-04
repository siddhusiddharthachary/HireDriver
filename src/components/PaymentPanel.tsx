"use client";

import { FormEvent, useState } from "react";
import { apiFetch } from "@/lib/fetcher";
import { formatMoney } from "@/lib/utils";

type PaymentConfig =
  | { mode: "paid" }
  | { mode: "demo"; amountPaise: number }
  | { mode: "manual_upi"; amountPaise: number; upiId: string; payeeName: string; upiUri: string };

export function PaymentPanel({ tripId, paymentStatus, amountPaise, onChanged }: { tripId: string; paymentStatus: string; amountPaise: number; onChanged: () => void }) {
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function beginPayment() {
    setLoading(true); setError(""); setMessage("");
    try {
      const next = await apiFetch<PaymentConfig>("/api/payments/create", {
        method: "POST",
        body: JSON.stringify({ tripId }),
      });
      setConfig(next);
      if (next.mode === "paid") return onChanged();
      if (next.mode === "demo") {
        await apiFetch("/api/payments/demo-confirm", { method: "POST", body: JSON.stringify({ tripId }) });
        setMessage("Demo payment confirmed. Approved drivers can now see the request.");
        onChanged();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Payment could not be started.");
    } finally { setLoading(false); }
  }

  async function submitManual(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      await apiFetch("/api/payments/manual-submit", { method: "POST", body: JSON.stringify({ tripId, utr }) });
      setMessage("Payment reference submitted. An administrator will verify it.");
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit the payment reference.");
    } finally { setLoading(false); }
  }

  if (paymentStatus === "submitted") {
    return <section className="panel payment-panel"><span className="eyebrow">Payment review</span><h2>UPI reference submitted</h2><p>The driver search starts only after an administrator confirms the incoming payment.</p></section>;
  }

  return (
    <section className="panel payment-panel">
      <span className="eyebrow">Publish the request</span>
      <div className="payment-heading">
        <div><h2>Pay the quoted trip fare</h2><p>No cash is accepted in the V1 pilot.</p></div>
        <strong>{formatMoney(amountPaise)}</strong>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      {!config || config.mode === "demo" ? (
        <button className="button button-primary button-large button-full" onClick={beginPayment} disabled={loading}>
          {loading ? "Starting payment…" : `Pay ${formatMoney(amountPaise)}`}
        </button>
      ) : null}
      {config?.mode === "manual_upi" && (
        <div className="manual-payment">
          <div className="upi-box">
            <span>Pay exactly</span><strong>{formatMoney(config.amountPaise)}</strong><span>to</span><code>{config.upiId}</code>
            <a className="button button-secondary button-full" href={config.upiUri}>Open a UPI app</a>
          </div>
          <form className="form-stack" onSubmit={submitManual}>
            <label className="field"><span>UPI transaction reference / UTR</span><input required minLength={6} maxLength={30} value={utr} onChange={(event) => setUtr(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="Enter after payment" /></label>
            <button className="button button-primary button-full" disabled={loading}>{loading ? "Submitting…" : "I paid — submit reference"}</button>
          </form>
        </div>
      )}
      <p className="microcopy centered-copy">Do not share either OTP until the corresponding start or end handoff.</p>
    </section>
  );
}

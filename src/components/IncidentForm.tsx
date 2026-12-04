"use client";

import { FormEvent, useState } from "react";
import { EvidenceUploader } from "@/components/EvidenceUploader";
import { apiFetch } from "@/lib/fetcher";

export function IncidentForm({ tripId }: { tripId: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [emergencyServicesContacted, setEmergencyServicesContacted] = useState(false);
  const [policeReference, setPoliceReference] = useState("");
  const [insurerReference, setInsurerReference] = useState("");
  const [evidencePaths, setEvidencePaths] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError(""); setMessage("");
    try {
      await apiFetch("/api/incidents", {
        method: "POST",
        body: JSON.stringify({ tripId, category, description, emergencyServicesContacted, policeReference, insurerReference, evidencePaths }),
      });
      setMessage("Incident submitted. Support will preserve the trip record and review it.");
      setDescription(""); setEvidencePaths([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit the incident.");
    } finally { setLoading(false); }
  }

  return (
    <section className="panel danger-panel">
      <div className="section-row"><div><span className="eyebrow">Safety and disputes</span><h2>Report an incident</h2></div><button type="button" className="button button-danger button-small" onClick={() => setOpen(!open)}>{open ? "Close" : "Open report"}</button></div>
      <p className="muted">For immediate danger, injury, or a collision, call 112 first. HireDriver records evidence and facilitates review; it does not replace police, medical, insurer, or court processes.</p>
      {open && (
        <form className="form-stack inline-form" onSubmit={submit}>
          {error && <div className="alert alert-error">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}
          <label className="field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="accident">Accident or injury</option><option value="unsafe_vehicle">Unsafe vehicle</option><option value="aggressive_behavior">Aggressive behaviour</option><option value="harassment">Harassment</option><option value="traffic_fine">Traffic fine</option><option value="vehicle_damage">Vehicle damage</option><option value="payment">Payment</option><option value="other">Other</option></select></label>
          <label className="field"><span>What happened?</span><textarea required minLength={20} maxLength={3000} rows={6} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          <div className="form-grid two-columns">
            <label className="field"><span>Police / diary reference (optional)</span><input maxLength={200} value={policeReference} onChange={(event) => setPoliceReference(event.target.value)} /></label>
            <label className="field"><span>Insurer claim reference (optional)</span><input maxLength={200} value={insurerReference} onChange={(event) => setInsurerReference(event.target.value)} /></label>
          </div>
          <label className="checkbox-row"><input type="checkbox" checked={emergencyServicesContacted} onChange={(event) => setEmergencyServicesContacted(event.target.checked)} /><span>Emergency services, police, or medical help were contacted.</span></label>
          <EvidenceUploader paths={evidencePaths} onChange={setEvidencePaths} maxFiles={8} />
          <button className="button button-danger" disabled={loading}>{loading ? "Submitting…" : "Submit incident"}</button>
        </form>
      )}
    </section>
  );
}

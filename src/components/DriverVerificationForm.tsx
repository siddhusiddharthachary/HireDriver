"use client";

import { FormEvent, useEffect, useState } from "react";
import { PrivateFileUploader } from "@/components/PrivateFileUploader";
import { DRIVER_DOCUMENT_BUCKET } from "@/lib/constants";
import { apiFetch } from "@/lib/fetcher";
import type { DriverVerification, Profile } from "@/lib/types";
import { normalizePhone } from "@/lib/utils";

export function DriverVerificationForm({ profile }: { profile: Profile }) {
  const [verification, setVerification] = useState<DriverVerification | null>(null);
  const [licenseNumber, setLicenseNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [licenseExpiry, setLicenseExpiry] = useState("");
  const [experienceYears, setExperienceYears] = useState(2);
  const [canDriveManual, setCanDriveManual] = useState(false);
  const [canDriveAutomatic, setCanDriveAutomatic] = useState(true);
  const [canDriveEv, setCanDriveEv] = useState(false);
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [payoutUpi, setPayoutUpi] = useState("");
  const [profilePhotoPath, setProfilePhotoPath] = useState("");
  const [licensePath, setLicensePath] = useState("");
  const [identityPath, setIdentityPath] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiFetch<{ driverVerification: DriverVerification | null }>("/api/profile")
      .then(({ driverVerification }) => {
        setVerification(driverVerification);
        if (driverVerification) {
          setLicenseNumber(driverVerification.licenseNumber);
          setDateOfBirth(driverVerification.dateOfBirth);
          setLicenseExpiry(driverVerification.licenseExpiry);
          setExperienceYears(driverVerification.experienceYears);
          setCanDriveManual(driverVerification.canDriveManual);
          setCanDriveAutomatic(driverVerification.canDriveAutomatic);
          setCanDriveEv(driverVerification.canDriveEv);
          setEmergencyContactName(driverVerification.emergencyContactName);
          setEmergencyContactPhone(driverVerification.emergencyContactPhone);
          setPayoutUpi(driverVerification.payoutUpi);
          setProfilePhotoPath(driverVerification.profilePhotoPath ?? "");
          setLicensePath(driverVerification.licensePath ?? "");
          setIdentityPath(driverVerification.identityPath ?? "");
        }
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load verification."))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      await apiFetch("/api/profile/driver", {
        method: "PUT",
        body: JSON.stringify({
          licenseNumber,
          dateOfBirth,
          licenseExpiry,
          experienceYears,
          canDriveManual,
          canDriveAutomatic,
          canDriveEv,
          emergencyContactName,
          emergencyContactPhone,
          payoutUpi,
          profilePhotoPath,
          licensePath,
          identityPath,
        }),
      });
      setMessage("Verification submitted. An administrator must review the original documents before approval.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not submit verification.");
    } finally { setSaving(false); }
  }

  if (loading) return <div className="panel"><div className="progress-line" /><p className="muted">Loading verification profile…</p></div>;

  return (
    <form className="panel form-stack verification-form" onSubmit={submit}>
      <div><span className="eyebrow">Driver verification</span><h2>Licence, identity, and payout</h2><p className="muted">V1 uses manual review. Uploads remain private and are shown only through temporary signed links.</p></div>
      <div className={`alert ${profile.approvalStatus === "approved" ? "alert-success" : "alert-warning"}`}>
        Current status: <strong>{profile.approvalStatus}</strong>{verification?.verificationNotes ? ` — ${verification.verificationNotes}` : ""}
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}
      <div className="form-grid two-columns">
        <label className="field"><span>LMV licence number</span><input required minLength={5} maxLength={30} value={licenseNumber} onChange={(event) => setLicenseNumber(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} /></label>
        <label className="field"><span>Date of birth</span><input type="date" required max={new Date(new Date().setFullYear(new Date().getFullYear() - 21)).toISOString().slice(0, 10)} value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} /><small>Drivers must be 21 or older for this pilot.</small></label>
        <label className="field"><span>Licence expiry</span><input type="date" required min={new Date().toISOString().slice(0, 10)} value={licenseExpiry} onChange={(event) => setLicenseExpiry(event.target.value)} /></label>
        <label className="field"><span>Four-wheeler experience (years)</span><input type="number" required min={2} max={60} value={experienceYears} onChange={(event) => setExperienceYears(Number(event.target.value))} /></label>
        <label className="field"><span>Payout UPI ID</span><input required minLength={5} maxLength={100} value={payoutUpi} onChange={(event) => setPayoutUpi(event.target.value)} placeholder="driver@bank" /></label>
      </div>
      <fieldset className="check-group">
        <legend>Vehicles you can safely drive</legend>
        <label className="checkbox-row"><input type="checkbox" checked={canDriveManual} onChange={(event) => setCanDriveManual(event.target.checked)} /><span>Manual transmission</span></label>
        <label className="checkbox-row"><input type="checkbox" checked={canDriveAutomatic} onChange={(event) => setCanDriveAutomatic(event.target.checked)} /><span>Automatic transmission</span></label>
        <label className="checkbox-row"><input type="checkbox" checked={canDriveEv} onChange={(event) => setCanDriveEv(event.target.checked)} /><span>Electric vehicles</span></label>
      </fieldset>
      <div className="form-grid two-columns">
        <label className="field"><span>Emergency-contact name</span><input required minLength={2} maxLength={100} value={emergencyContactName} onChange={(event) => setEmergencyContactName(event.target.value)} /></label>
        <label className="field"><span>Emergency-contact phone</span><input required minLength={8} maxLength={16} inputMode="tel" value={emergencyContactPhone} onChange={(event) => setEmergencyContactPhone(normalizePhone(event.target.value))} /></label>
      </div>
      <div className="upload-grid">
        <PrivateFileUploader bucket={DRIVER_DOCUMENT_BUCKET} kind="profile-photo" label="Recent profile photo" existingPath={profilePhotoPath} onUploaded={setProfilePhotoPath} />
        <PrivateFileUploader bucket={DRIVER_DOCUMENT_BUCKET} kind="licence" label="Driving licence — front and back in one file" existingPath={licensePath} onUploaded={setLicensePath} />
        <PrivateFileUploader bucket={DRIVER_DOCUMENT_BUCKET} kind="identity" label="Government photo ID" existingPath={identityPath} onUploaded={setIdentityPath} />
      </div>
      <label className="checkbox-row"><input type="checkbox" required /><span>I confirm these documents belong to me, are current, and may be checked against official records before activation.</span></label>
      <button className="button button-primary" disabled={saving}>{saving ? "Submitting…" : "Submit for review"}</button>
    </form>
  );
}

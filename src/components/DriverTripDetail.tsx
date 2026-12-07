"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { EvidenceUploader } from "@/components/EvidenceUploader";
import { IncidentForm } from "@/components/IncidentForm";
import { LocationTracker } from "@/components/LocationTracker";
import { RatingForm } from "@/components/RatingForm";
import { StatusBadge } from "@/components/StatusBadge";
import { TripTimeline } from "@/components/TripTimeline";
import { TRIP_STATUS_HELP } from "@/lib/constants";
import { apiFetch } from "@/lib/fetcher";
import type { TripView } from "@/lib/types";
import { coordinatesMapUrl, formatDateTime, formatMoney, mapsSearchUrl } from "@/lib/utils";

export function DriverTripDetail({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [trip, setTrip] = useState<TripView | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [otp, setOtp] = useState("");
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [releaseReason, setReleaseReason] = useState("");
  const [refusalOpen, setRefusalOpen] = useState(false);
  const [refusalType, setRefusalType] = useState<"vehicle_unsafe" | "safety_refused">("vehicle_unsafe");
  const [refusalReason, setRefusalReason] = useState("");
  const [evidencePaths, setEvidencePaths] = useState<string[]>([]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await apiFetch<{ trip: TripView }>(`/api/trips/${tripId}`, { cache: "no-store" });
      setTrip(response.trip); setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the trip.");
    } finally { if (!silent) setLoading(false); }
  }, [tripId]);

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void load();
    }, 0);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void load(true);
      }
    }, 8_000);

    return () => {
      window.clearTimeout(initialLoadTimer);
      window.clearInterval(refreshTimer);
    };
  }, [load]);

  async function action(path: string, body?: object) {
    setBusy(true); setError("");
    try {
      await apiFetch(`/api/trips/${tripId}/${path}`, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      setOtp("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Action failed.");
    } finally { setBusy(false); }
  }

  async function submitOtp(event: FormEvent, kind: "start" | "complete") {
    event.preventDefault();
    await action(kind, { otp });
  }

  async function release(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      await apiFetch(`/api/trips/${tripId}/driver-release`, {
        method: "POST",
        body: JSON.stringify({ reason: releaseReason }),
      });
      router.replace("/driver");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not release this assignment.");
      setBusy(false);
    }
  }

  async function refuse(event: FormEvent) {
    event.preventDefault();
    await action("refuse", { type: refusalType, reason: refusalReason, evidencePaths });
    setRefusalOpen(false);
  }

  if (loading) return <main className="app-main container"><div className="detail-skeleton" /></main>;
  if (!trip) return <main className="app-main container"><div className="alert alert-error">{error || "Trip not found."}</div></main>;
  const locationActive = ["driver_en_route", "driver_arrived", "vehicle_check", "trip_in_progress"].includes(trip.status);
  const preStart = ["driver_assigned", "driver_en_route", "driver_arrived", "vehicle_check"].includes(trip.status);

  return (
    <main className="app-main container detail-page">
      <section className="panel detail-hero">
        <div><span className="eyebrow">Assignment {trip.id.slice(0, 8)}</span><h1>{trip.pickupZone.name} → {trip.dropZone.name}</h1><p>{TRIP_STATUS_HELP[trip.status]}</p></div>
        <StatusBadge status={trip.status} />
        <TripTimeline status={trip.status} />
      </section>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="detail-grid">
        <div className="detail-content">
          <section className="panel">
            <span className="eyebrow">Route and vehicle</span><h2>Before you drive</h2>
            <dl className="detail-list">
              <div><dt>Pickup</dt><dd>{trip.pickupAddress}<small><a className="inline-link" target="_blank" rel="noreferrer" href={trip.pickupLatitude && trip.pickupLongitude ? coordinatesMapUrl(trip.pickupLatitude, trip.pickupLongitude) : mapsSearchUrl(trip.pickupAddress)}>Open pickup in Maps ↗</a></small></dd></div>
              <div><dt>Destination</dt><dd>{trip.destinationAddress}<small><a className="inline-link" target="_blank" rel="noreferrer" href={mapsSearchUrl(trip.destinationAddress)}>Open destination in Maps ↗</a></small></dd></div>
              <div><dt>Vehicle</dt><dd>{trip.vehicle?.makeModel} · {trip.vehicle?.registrationNumber}<small>{trip.vehicle?.transmission} · {trip.vehicle?.fuelType} · insurance until {trip.vehicle?.insuranceValidUntil} · {trip.vehicle?.pucValidUntil ? `PUC until ${trip.vehicle.pucValidUntil}` : "PUC not applicable"}</small></dd></div>
              <div><dt>Passengers</dt><dd>{trip.passengerCount}</dd></div>
              <div><dt>Owner notes</dt><dd>{trip.notes || "None"}</dd></div>
              <div><dt>Expected earnings</dt><dd className="large-value">{formatMoney(trip.driverEarningPaise)}<small>Moved to pending earnings after the end OTP.</small></dd></div>
            </dl>
          </section>

          <section className="panel worker-actions-panel">
            <span className="eyebrow">Trip controls</span><h2>Update the owner as you move</h2>
            {trip.status === "driver_assigned" && <button className="button button-primary button-large" disabled={busy} onClick={() => action("transition", { status: "driver_en_route" })}>I am heading to pickup</button>}
            {trip.status === "driver_en_route" && <button className="button button-primary button-large" disabled={busy} onClick={() => action("transition", { status: "driver_arrived" })}>I have arrived</button>}
            {trip.status === "driver_arrived" && <button className="button button-primary button-large" disabled={busy} onClick={() => action("transition", { status: "vehicle_check" })}>Vehicle inspected and safe</button>}
            {trip.status === "vehicle_check" && (
              <form className="otp-form" onSubmit={(event) => submitOtp(event, "start")}><label className="field"><span>Start OTP from owner</span><input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="0000" /></label><button className="button button-primary" disabled={busy}>Start trip</button></form>
            )}
            {trip.status === "trip_in_progress" && (
              <form className="otp-form" onSubmit={(event) => submitOtp(event, "complete")}><label className="field"><span>End OTP at destination</span><input required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="0000" /></label><button className="button button-primary" disabled={busy}>Complete trip</button></form>
            )}
            {trip.status === "completed" && <div className="alert alert-success">Trip complete. Earnings were added to the pending payout ledger.</div>}
            <LocationTracker tripId={trip.id} active={locationActive} />
            <div className="action-row wrap">
              <a className="button button-danger" href="tel:112">Call 112</a>
              {trip.owner?.phone && <a className="button button-secondary" href={`tel:${trip.owner.phone}`}>Call owner</a>}
              {preStart && <button type="button" className="button button-ghost" onClick={() => setReleaseOpen(!releaseOpen)}>Release assignment</button>}
              {["driver_arrived", "vehicle_check", "trip_in_progress"].includes(trip.status) && <button type="button" className="button button-danger" onClick={() => setRefusalOpen(!refusalOpen)}>Safety refusal</button>}
            </div>

            {releaseOpen && (
              <form className="inline-form form-stack" onSubmit={release}><div className="alert alert-warning">Releasing a trip returns it to other drivers and adds a reliability strike.</div><label className="field"><span>Reason</span><textarea required minLength={3} maxLength={500} rows={3} value={releaseReason} onChange={(event) => setReleaseReason(event.target.value)} /></label><button className="button button-danger" disabled={busy}>Confirm release</button></form>
            )}
            {refusalOpen && (
              <form className="inline-form form-stack" onSubmit={refuse}>
                <label className="field"><span>Refusal type</span><select value={refusalType} onChange={(event) => setRefusalType(event.target.value as typeof refusalType)}><option value="vehicle_unsafe">Vehicle unsafe or non-compliant</option><option value="safety_refused">Aggression, harassment, illegal activity, or immediate danger</option></select></label>
                <label className="field"><span>Describe the safety issue</span><textarea required minLength={10} maxLength={1000} rows={5} value={refusalReason} onChange={(event) => setRefusalReason(event.target.value)} /></label>
                <EvidenceUploader paths={evidencePaths} onChange={setEvidencePaths} />
                <button className="button button-danger" disabled={busy}>End assignment for safety</button>
              </form>
            )}
          </section>
        </div>

        <aside className="detail-sidebar">
          <section className="panel person-card"><div className="person-avatar">{trip.owner?.fullName.slice(0, 1).toUpperCase()}</div><span className="eyebrow">Car owner</span><h2>{trip.owner?.fullName}</h2>{trip.owner?.phone && <a className="button button-secondary button-full" href={`tel:${trip.owner.phone}`}>Call {trip.owner.phone}</a>}</section>
          <section className="panel fee-card"><div><span>Owner paid</span><strong>{formatMoney(trip.totalFarePaise)}</strong></div><div><span>Your earnings</span><strong>{formatMoney(trip.driverEarningPaise)}</strong></div><div><span>Created</span><strong>{formatDateTime(trip.createdAt)}</strong></div></section>
          <section className="panel warning-panel"><strong>Non-negotiable</strong><p className="muted">The owner or authorised adult must stay in the car. Never take the car alone, retain the keys, accept cash, or continue with an unsafe vehicle.</p></section>
        </aside>
      </div>

      {trip.status === "completed" && <RatingForm tripId={trip.id} targetLabel="the owner" />}
      <IncidentForm tripId={trip.id} />
      <div className="page-footer-actions"><Link href="/driver" className="button button-ghost">← Back to dashboard</Link></div>
    </main>
  );
}

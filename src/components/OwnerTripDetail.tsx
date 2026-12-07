"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { IncidentForm } from "@/components/IncidentForm";
import { PaymentPanel } from "@/components/PaymentPanel";
import { RatingForm } from "@/components/RatingForm";
import { StatusBadge } from "@/components/StatusBadge";
import { TripTimeline } from "@/components/TripTimeline";
import { TRIP_STATUS_HELP } from "@/lib/constants";
import { apiFetch } from "@/lib/fetcher";
import type { TripView } from "@/lib/types";
import { coordinatesMapUrl, formatDateTime, formatMoney, mapsSearchUrl } from "@/lib/utils";

const CANCELLABLE = new Set(["awaiting_payment", "payment_review", "searching", "driver_assigned", "driver_en_route", "driver_arrived", "vehicle_check"]);

export function OwnerTripDetail({ tripId }: { tripId: string }) {
  const [trip, setTrip] = useState<TripView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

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

  async function cancel(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await apiFetch<{ refund_amount_paise?: number; cancellation_fee_paise?: number }>(`/api/trips/${tripId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: cancelReason }),
      });
      setCancelOpen(false);
      setCancelReason("");
      await load();
      if (result.refund_amount_paise) {
        alert(`Cancellation recorded. Refund to process: ${formatMoney(result.refund_amount_paise)}.`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not cancel the trip.");
    } finally { setBusy(false); }
  }

  async function copyShare() {
    if (!trip?.shareToken) return;
    const url = `${window.location.origin}/share/${trip.shareToken}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  if (loading) return <main className="app-main container"><div className="detail-skeleton" /></main>;
  if (!trip) return <main className="app-main container"><div className="alert alert-error">{error || "Trip not found."}</div></main>;

  const showStartOtp = ["driver_assigned", "driver_en_route", "driver_arrived", "vehicle_check"].includes(trip.status);
  const showEndOtp = trip.status === "trip_in_progress";
  const shareAvailable = !["awaiting_payment", "payment_review", "cancelled"].includes(trip.status);

  return (
    <main className="app-main container detail-page">
      <section className="panel detail-hero">
        <div><span className="eyebrow">Trip {trip.id.slice(0, 8)}</span><h1>{trip.pickupZone.name} → {trip.dropZone.name}</h1><p>{TRIP_STATUS_HELP[trip.status]}</p></div>
        <StatusBadge status={trip.status} />
        <TripTimeline status={trip.status} />
      </section>
      {error && <div className="alert alert-error">{error}</div>}

      {(trip.status === "awaiting_payment" || trip.status === "payment_review") && (
        <PaymentPanel tripId={trip.id} paymentStatus={trip.paymentStatus} amountPaise={trip.totalFarePaise} onChanged={() => load()} />
      )}

      <div className="detail-grid">
        <div className="detail-content">
          <section className="panel">
            <div className="section-row"><div><span className="eyebrow">Route</span><h2>Trip details</h2></div>{shareAvailable && <button className="button button-secondary button-small" type="button" onClick={copyShare}>{copied ? "Copied" : "Copy live-share link"}</button>}</div>
            <dl className="detail-list">
              <div><dt>Pickup</dt><dd>{trip.pickupAddress}<small><a className="inline-link" target="_blank" rel="noreferrer" href={trip.pickupLatitude && trip.pickupLongitude ? coordinatesMapUrl(trip.pickupLatitude, trip.pickupLongitude) : mapsSearchUrl(trip.pickupAddress)}>Open in Maps ↗</a></small></dd></div>
              <div><dt>Destination</dt><dd>{trip.destinationAddress}<small><a className="inline-link" target="_blank" rel="noreferrer" href={mapsSearchUrl(trip.destinationAddress)}>Open in Maps ↗</a></small></dd></div>
              <div><dt>Vehicle</dt><dd>{trip.vehicle?.makeModel} · {trip.vehicle?.registrationNumber}<small>{trip.vehicle?.transmission} · {trip.vehicle?.fuelType} · {trip.vehicle?.seatCount} seats</small></dd></div>
              <div><dt>Passengers</dt><dd>{trip.passengerCount}</dd></div>
              <div><dt>Request created</dt><dd>{formatDateTime(trip.createdAt)}</dd></div>
              <div><dt>Notes</dt><dd>{trip.notes || "None"}</dd></div>
            </dl>
          </section>

          {trip.latestLocation && (
            <section className="panel live-location-card">
              <div><span className="eyebrow">Last location update</span><h2>Driver location</h2><p>Updated {formatDateTime(trip.latestLocation.recordedAt)}. Browser location is a pilot signal, not a guaranteed emergency-tracking service.</p></div>
              <a className="button button-secondary" target="_blank" rel="noreferrer" href={coordinatesMapUrl(trip.latestLocation.latitude, trip.latestLocation.longitude)}>Open latest point in Maps</a>
            </section>
          )}

          <section className="panel action-panel">
            <div><span className="eyebrow">Actions</span><h2>Manage this trip</h2></div>
            <div className="action-row wrap">
              <a className="button button-danger" href="tel:112">Call 112</a>
              {trip.driver?.phone && <a className="button button-secondary" href={`tel:${trip.driver.phone}`}>Call driver</a>}
              {CANCELLABLE.has(trip.status) && <button type="button" className="button button-ghost" onClick={() => setCancelOpen(!cancelOpen)}>Cancel request</button>}
              <button type="button" className="button button-ghost" onClick={() => load()}>Refresh</button>
            </div>
            {cancelOpen && (
              <form className="inline-form form-stack" onSubmit={cancel}>
                <div className="alert alert-warning">After the two-minute free window following driver assignment, a ₹99 cancellation fee may apply. A trip cannot be cancelled in-app after the start OTP.</div>
                <label className="field"><span>Reason</span><textarea required minLength={3} maxLength={500} rows={3} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} /></label>
                <button className="button button-danger" disabled={busy}>{busy ? "Cancelling…" : "Confirm cancellation"}</button>
              </form>
            )}
          </section>
        </div>

        <aside className="detail-sidebar">
          {trip.driver ? (
            <section className="panel person-card"><div className="person-avatar">{trip.driver.fullName.slice(0, 1).toUpperCase()}</div><span className="eyebrow">Assigned driver</span><h2>{trip.driver.fullName}</h2><a className="button button-secondary button-full" href={`tel:${trip.driver.phone}`}>Call {trip.driver.phone}</a></section>
          ) : (
            <section className="panel waiting-card centered-copy"><div className="pulse-ring">⌁</div><h2>Searching for a driver</h2><p className="muted">The first compatible approved driver in your pickup zone can accept.</p></section>
          )}
          {showStartOtp && trip.startOtp && <section className="panel otp-card"><span className="eyebrow">Start OTP</span><strong>{trip.startOtp}</strong><p>Share only after the driver arrives and both of you complete the vehicle check.</p></section>}
          {showEndOtp && trip.endOtp && <section className="panel otp-card"><span className="eyebrow">End OTP</span><strong>{trip.endOtp}</strong><p>Share only after reaching the destination and receiving the keys.</p></section>}
          <section className="panel fee-card"><div><span>Base fare</span><strong>{formatMoney(trip.baseFarePaise)}</strong></div><div><span>Night fee</span><strong>{formatMoney(trip.nightFeePaise)}</strong></div><div><span>Total</span><strong>{formatMoney(trip.totalFarePaise)}</strong></div><div><span>Payment</span><strong>{trip.paymentStatus}</strong></div></section>
        </aside>
      </div>

      {trip.status === "completed" && <RatingForm tripId={trip.id} targetLabel="your driver" />}
      <IncidentForm tripId={trip.id} />
      <div className="page-footer-actions"><Link href="/owner" className="button button-ghost">← Back to dashboard</Link></div>
    </main>
  );
}

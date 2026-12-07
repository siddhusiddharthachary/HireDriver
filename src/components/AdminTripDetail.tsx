"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { TripTimeline } from "@/components/TripTimeline";
import { apiFetch } from "@/lib/fetcher";
import type { TripView } from "@/lib/types";
import { coordinatesMapUrl, formatDateTime, formatMoney, mapsSearchUrl } from "@/lib/utils";

export function AdminTripDetail({ tripId }: { tripId: string }) {
  const [trip, setTrip] = useState<TripView | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const response = await apiFetch<{ trip: TripView }>(`/api/trips/${tripId}`, { cache: "no-store" });
      setTrip(response.trip); setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load the trip.");
    }
  }, [tripId]);

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(initialLoadTimer);
  }, [load]);
  if (!trip) return <main className="app-main container">{error ? <div className="alert alert-error">{error}</div> : <div className="detail-skeleton" />}</main>;

  return (
    <main className="app-main container detail-page">
      <section className="panel detail-hero"><div><span className="eyebrow">Administrator trip view</span><h1>{trip.pickupZone.name} → {trip.dropZone.name}</h1><p>Trip ID: {trip.id}</p></div><StatusBadge status={trip.status} /><TripTimeline status={trip.status} /></section>
      <div className="detail-grid">
        <section className="panel">
          <h2>Operational record</h2>
          <dl className="detail-list">
            <div><dt>Owner</dt><dd>{trip.owner?.fullName} · {trip.owner?.phone}</dd></div>
            <div><dt>Driver</dt><dd>{trip.driver ? `${trip.driver.fullName} · ${trip.driver.phone}` : "Not assigned"}</dd></div>
            <div><dt>Pickup</dt><dd>{trip.pickupAddress}<small><a className="inline-link" target="_blank" rel="noreferrer" href={trip.pickupLatitude && trip.pickupLongitude ? coordinatesMapUrl(trip.pickupLatitude, trip.pickupLongitude) : mapsSearchUrl(trip.pickupAddress)}>Maps ↗</a></small></dd></div>
            <div><dt>Destination</dt><dd>{trip.destinationAddress}</dd></div>
            <div><dt>Vehicle</dt><dd>{trip.vehicle?.makeModel} · {trip.vehicle?.registrationNumber} · {trip.vehicle?.transmission} · {trip.vehicle?.fuelType}</dd></div>
            <div><dt>Fare</dt><dd>{formatMoney(trip.totalFarePaise)} · payment {trip.paymentStatus}</dd></div>
            <div><dt>Created</dt><dd>{formatDateTime(trip.createdAt)}</dd></div>
            <div><dt>Assigned</dt><dd>{formatDateTime(trip.assignedAt)}</dd></div>
            <div><dt>Started</dt><dd>{formatDateTime(trip.startedAt)}</dd></div>
            <div><dt>Completed</dt><dd>{formatDateTime(trip.completedAt)}</dd></div>
            <div><dt>Cancellation / safety</dt><dd>{trip.cancellationReason || trip.safetyReason || "—"}</dd></div>
          </dl>
        </section>
        <aside className="detail-sidebar">
          <section className="panel otp-card"><span className="eyebrow">Start OTP</span><strong>{trip.startOtp ?? "—"}</strong></section>
          <section className="panel otp-card"><span className="eyebrow">End OTP</span><strong>{trip.endOtp ?? "—"}</strong></section>
          {trip.latestLocation && <section className="panel"><h2>Latest location</h2><p>{formatDateTime(trip.latestLocation.recordedAt)}</p><a className="button button-secondary button-full" target="_blank" rel="noreferrer" href={coordinatesMapUrl(trip.latestLocation.latitude, trip.latestLocation.longitude)}>Open in Maps</a></section>}
        </aside>
      </div>
      <div className="page-footer-actions"><Link href="/admin" className="button button-ghost">← Back to control room</Link></div>
    </main>
  );
}

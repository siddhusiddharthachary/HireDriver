"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { TripCard } from "@/components/TripCard";
import { apiFetch } from "@/lib/fetcher";
import type { DriverTripsResponse, Profile, Zone } from "@/lib/types";
import { formatMoney, formatRelativeTime } from "@/lib/utils";

export function DriverDashboard({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [data, setData] = useState<DriverTripsResponse>({ available: [], active: [], history: [], earnings: { pendingPaise: 0, paidPaise: 0 } });
  const [zones, setZones] = useState<Zone[]>([]);
  const [zoneId, setZoneId] = useState(profile.currentZoneId ?? "");
  const [available, setAvailable] = useState(profile.isAvailable);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [trips, zoneResponse] = await Promise.all([
        apiFetch<DriverTripsResponse>("/api/trips", { cache: "no-store" }),
        apiFetch<{ zones: Zone[] }>("/api/zones", { cache: "no-store" }),
      ]);
      setData(trips);
      setZones(zoneResponse.zones);
      setError("");
      setZoneId((currentZoneId) => currentZoneId || zoneResponse.zones[0]?.id || "");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load driver requests.");
    } finally { if (!silent) setLoading(false); }
  }, []);

  useEffect(() => {
    const initialLoadTimer = window.setTimeout(() => {
      void load();
    }, 0);
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void load(true);
      }
    }, 10_000);

    return () => {
      window.clearTimeout(initialLoadTimer);
      window.clearInterval(refreshTimer);
    };
  }, [load]);

  async function toggleAvailability() {
    setBusy(true); setError("");
    try {
      const next = !available;
      await apiFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify({ fullName: profile.fullName, phone: profile.phone, isAvailable: next, currentZoneId: zoneId || null }),
      });
      setAvailable(next);
      await load(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not change availability.");
    } finally { setBusy(false); }
  }

  async function accept(tripId: string) {
    setBusy(true); setError("");
    try {
      await apiFetch(`/api/trips/${tripId}/accept`, { method: "POST" });
      router.push(`/driver/trips/${tripId}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This request is no longer available.");
      await load(true);
    } finally { setBusy(false); }
  }

  if (profile.approvalStatus !== "approved") {
    return (
      <main className="app-main container">
        <section className="approval-card">
          <div className="approval-icon">⌁</div>
          <span className="eyebrow">Driver activation</span>
          <h1>{profile.approvalStatus === "pending" ? "Complete verification" : "Account needs attention"}</h1>
          <p>{profile.suspensionReason || "Upload your licence, identity document, profile photo, emergency contact, and payout UPI. An administrator must approve the originals before you can accept trips."}</p>
          <Link href="/profile" className="button button-primary">Open verification profile</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="app-main container">
      <section className="dashboard-hero">
        <div><span className="eyebrow">Driver dashboard</span><h1>Drive safely. Earn transparently.</h1><p>Choose one pickup zone, go online, and accept only vehicles you are verified to drive.</p></div>
        <div className="availability-control">
          <select aria-label="Current pickup zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} disabled={available || busy}>
            <option value="">Select pickup zone</option>{zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
          </select>
          <button className={`availability-toggle ${available ? "on" : "off"}`} onClick={toggleAvailability} disabled={busy || (!available && !zoneId)}>
            <span className="availability-dot" />{busy ? "Updating…" : available ? "Available" : "Go online"}
          </button>
        </div>
      </section>
      <section className="metric-grid">
        <div className="metric-card"><span>Open requests</span><strong>{data.available.length}</strong></div>
        <div className="metric-card"><span>Pending earnings</span><strong>{formatMoney(data.earnings.pendingPaise)}</strong></div>
        <div className="metric-card"><span>Paid earnings</span><strong>{formatMoney(data.earnings.paidPaise)}</strong></div>
      </section>
      {error && <div className="alert alert-error with-action">{error}<button onClick={() => load()}>Retry</button></div>}
      {data.active.length > 0 && (
        <section className="dashboard-section featured-section">
          <div className="section-row"><div><span className="eyebrow">Current assignment</span><h2>Complete this trip first</h2></div></div>
          <div className="card-grid single-card">{data.active.map((trip) => <TripCard key={trip.id} trip={trip} href={`/driver/trips/${trip.id}`} />)}</div>
        </section>
      )}
      <section className="dashboard-section">
        <div className="section-row"><div><span className="eyebrow">Nearby by zone</span><h2>Available requests</h2></div><button className="text-button" onClick={() => load()} disabled={loading}>Refresh</button></div>
        {!available ? <EmptyState title="You are offline" description="Select your current pickup zone and go online to receive compatible requests." /> : loading ? <div className="available-grid"><div className="skeleton-card" /></div> : data.available.length ? (
          <div className="available-grid">{data.available.map((trip) => (
            <article className="available-card" key={trip.id}>
              <div className="available-card-top"><span className="live-pill">Live</span><span>{formatRelativeTime(trip.createdAt)}</span></div>
              <h3>{trip.pickupZone.name} → {trip.dropZone.name}</h3>
              <p>{trip.pickupAddress}</p>
              <dl>
                <div><dt>Fare</dt><dd>{formatMoney(trip.totalFarePaise)}</dd></div>
                <div><dt>Car</dt><dd>{trip.vehicle?.makeModel}</dd></div>
                <div><dt>Transmission</dt><dd>{trip.vehicle?.transmission}</dd></div>
                <div><dt>Passengers</dt><dd>{trip.passengerCount}</dd></div>
              </dl>
              <button className="button button-primary button-full" onClick={() => accept(trip.id)} disabled={busy || data.active.length > 0}>Accept trip</button>
            </article>
          ))}</div>
        ) : <EmptyState title="No compatible requests" description="Requests in this zone will appear here. Keep the app open and refresh periodically." />}
      </section>
      <section className="dashboard-section"><div className="section-row"><div><span className="eyebrow">History</span><h2>Recent trips</h2></div></div>{data.history.length ? <div className="card-grid">{data.history.slice(0, 12).map((trip) => <TripCard key={trip.id} trip={trip} href={`/driver/trips/${trip.id}`} compact />)}</div> : <p className="muted">Completed assignments will appear here.</p>}</section>
    </main>
  );
}

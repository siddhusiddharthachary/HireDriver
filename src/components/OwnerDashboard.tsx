"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/EmptyState";
import { TripCard } from "@/components/TripCard";
import { apiFetch } from "@/lib/fetcher";
import type { OwnerTripsResponse, Profile } from "@/lib/types";

export function OwnerDashboard({ profile }: { profile: Profile }) {
  const [data, setData] = useState<OwnerTripsResponse>({ active: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await apiFetch<OwnerTripsResponse>("/api/trips", { cache: "no-store" });
      setData(response); setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load trips.");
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

  const completed = data.history.filter((trip) => trip.status === "completed").length;
  return (
    <main className="app-main container">
      <section className="dashboard-hero">
        <div><span className="eyebrow">Owner dashboard</span><h1>Need someone to drive, {profile.fullName.split(" ")[0]}?</h1><p>Request a verified driver for your private car and stay inside the vehicle throughout the trip.</p></div>
        <Link href="/owner/trips/new" className="button button-primary button-large">+ Request a driver</Link>
      </section>
      <section className="metric-grid">
        <div className="metric-card"><span>Active requests</span><strong>{data.active.length}</strong></div>
        <div className="metric-card"><span>Completed trips</span><strong>{completed}</strong></div>
        <div className="metric-card"><span>Starting fare</span><strong>₹299</strong></div>
      </section>
      {error && <div className="alert alert-error with-action">{error}<button onClick={() => load()}>Retry</button></div>}
      <section className="dashboard-section">
        <div className="section-row"><div><span className="eyebrow">Live</span><h2>Active trips</h2></div><button className="text-button" onClick={() => load()} disabled={loading}>Refresh</button></div>
        {loading ? <div className="card-grid"><div className="skeleton-card" /></div> : data.active.length ? (
          <div className="card-grid">{data.active.map((trip) => <TripCard key={trip.id} trip={trip} href={`/owner/trips/${trip.id}`} />)}</div>
        ) : <EmptyState title="No active trip" description="Use an immediate request when you have your car but do not want to drive." actionLabel="Request a driver" actionHref="/owner/trips/new" />}
      </section>
      <section className="dashboard-section">
        <div className="section-row"><div><span className="eyebrow">Archive</span><h2>Recent history</h2></div></div>
        {data.history.length ? <div className="card-grid">{data.history.slice(0, 12).map((trip) => <TripCard key={trip.id} trip={trip} href={`/owner/trips/${trip.id}`} compact />)}</div> : <p className="muted">Completed and cancelled trips will appear here.</p>}
      </section>
    </main>
  );
}

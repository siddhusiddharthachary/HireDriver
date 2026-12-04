import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { TripTimeline } from "@/components/TripTimeline";
import { getPublicSharedTrip } from "@/lib/trips";
import { coordinatesMapUrl, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Shared live trip", robots: { index: false, follow: false } };

export default async function SharedTripPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const trip = await getPublicSharedTrip(token).catch(() => null);
  if (!trip) notFound();
  return (
    <main className="app-main">
      <div className="container narrow-page">
        <Link href="/" className="brand"><span className="brand-mark">HD</span><span>HireDriver</span></Link>
        <section className="page-heading"><span className="eyebrow">Shared by a trip participant</span><h1>{trip.pickupZone.name} → {trip.dropZone.name}</h1><p>This token reveals live pilot status. Do not forward it beyond trusted contacts.</p></section>
        <section className="panel detail-hero"><div><h2>Current status</h2><p>Last application update: {formatDateTime(trip.updatedAt)}</p></div><StatusBadge status={trip.status} /><TripTimeline status={trip.status} /></section>
        <section className="panel"><dl className="detail-list"><div><dt>Pickup</dt><dd>{trip.pickupAddress}</dd></div><div><dt>Destination</dt><dd>{trip.destinationAddress}</dd></div><div><dt>Vehicle</dt><dd>{trip.vehicle?.makeModel} · {trip.vehicle?.transmission}</dd></div><div><dt>Driver</dt><dd>{trip.driver?.fullName ?? "Not assigned"}</dd></div></dl></section>
        {trip.latestLocation ? <section className="panel live-location-card"><div><span className="eyebrow">Latest browser location</span><h2>Driver update</h2><p>Recorded {formatDateTime(trip.latestLocation.recordedAt)}. This is not a guaranteed emergency-tracking feed.</p></div><a className="button button-secondary" target="_blank" rel="noreferrer" href={coordinatesMapUrl(trip.latestLocation.latitude, trip.latestLocation.longitude)}>Open latest point in Maps</a></section> : <section className="panel"><p className="muted">No driver location has been shared yet.</p></section>}
        <section className="panel danger-panel"><h2>Emergency</h2><p>For immediate danger, injury, or a collision in India, contact public emergency services first.</p><a className="button button-danger" href="tel:112">Call 112</a></section>
      </div>
    </main>
  );
}

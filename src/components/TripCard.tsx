import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import type { TripView } from "@/lib/types";
import { formatDateTime, formatMoney } from "@/lib/utils";

export function TripCard({ trip, href, compact = false }: { trip: TripView; href: string; compact?: boolean }) {
  return (
    <Link href={href} className={`order-card ${compact ? "compact" : ""}`}>
      <div className="order-card-top">
        <div>
          <strong className="order-shop">{trip.pickupZone.name} → {trip.dropZone.name}</strong>
          <small>{formatDateTime(trip.createdAt)}</small>
        </div>
        <StatusBadge status={trip.status} />
      </div>
      <div className="order-card-body">
        <div><span>Fare</span><strong>{formatMoney(trip.totalFarePaise)}</strong></div>
        <div><span>Car</span><strong>{trip.vehicle?.makeModel ?? "Private car"}</strong></div>
        <div><span>Transmission</span><strong>{trip.vehicle?.transmission ?? "—"}</strong></div>
      </div>
      <div className="order-card-footer"><span>{trip.pickupAddress}</span><span>View trip →</span></div>
    </Link>
  );
}

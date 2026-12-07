"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/fetcher";
import type { IncidentView, LedgerEntry, TripView } from "@/lib/types";
import { formatDateTime, formatMoney } from "@/lib/utils";

interface AdminDriver {
  id: string;
  fullName: string;
  phone: string;
  approvalStatus: string;
  reliabilityStrikes: number;
  createdAt: string;
  verification: null | {
    licenseNumber: string;
    dateOfBirth: string | null;
    licenseExpiry: string | null;
    experienceYears: number | null;
    canDriveManual: boolean;
    canDriveAutomatic: boolean;
    canDriveEv: boolean;
    emergencyContactName: string;
    emergencyContactPhone: string;
    payoutUpi: string;
    verificationNotes: string | null;
    verifiedAt: string | null;
    profilePhotoUrl: string | null;
    licenseUrl: string | null;
    identityUrl: string | null;
    complete: boolean;
  };
}

interface AdminPayment {
  id: string;
  tripId: string;
  manualUtr: string;
  amountPaise: number;
  refundAmountPaise: number;
  status: string;
  createdAt: string;
  trip: TripView | null;
}

interface Overview {
  metrics: { pendingDrivers: number; paymentReviews: number; activeTrips: number; openIncidents: number };
  drivers: AdminDriver[];
  payments: AdminPayment[];
  trips: TripView[];
  incidents: IncidentView[];
  ledger: LedgerEntry[];
}

export function AdminDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await apiFetch<Overview>("/api/admin/overview", { cache: "no-store" }));
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load administration data.");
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
    }, 15_000);

    return () => {
      window.clearTimeout(initialLoadTimer);
      window.clearInterval(refreshTimer);
    };
  }, [load]);

  async function patch(url: string, body?: object) {
    setBusyId(url); setError("");
    try {
      await apiFetch(url, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
      await load(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Admin action failed.");
    } finally { setBusyId(""); }
  }

  function driverAction(driver: AdminDriver, action: "approve" | "reject" | "suspend" | "restore") {
    const note = window.prompt(`Admin note for ${action}:`, driver.verification?.verificationNotes ?? "") ?? "";
    if ((action === "reject" || action === "suspend") && !note.trim()) return;
    void patch(`/api/admin/drivers/${driver.id}`, { action, note });
  }

  function incidentAction(incident: IncidentView, action: "resolve" | "dismiss") {
    const response = window.prompt(
      `Resolution note for ${action}. Include the operational and payment/payout outcome:`,
      incident.resolutionNote ?? "",
    );
    if (response === null) return;
    const note = response.trim();
    if (note.length < 10) {
      window.alert("Add a clear resolution note of at least 10 characters.");
      return;
    }
    void patch(`/api/admin/incidents/${incident.id}`, { action, note });
  }

  if (loading || !data) return <main className="app-main container"><div className="detail-skeleton" />{error && <div className="alert alert-error">{error}</div>}</main>;

  return (
    <main className="app-main container admin-main">
      <section className="dashboard-hero"><div><span className="eyebrow">Closed-beta operations</span><h1>HireDriver control room</h1><p>Verify every driver manually, verify incoming UPI funds independently, and treat every safety report as a human-review case.</p></div><button className="button button-secondary" onClick={() => load()}>Refresh</button></section>
      <section className="metric-grid admin-metrics">
        <div className="metric-card"><span>Pending drivers</span><strong>{data.metrics.pendingDrivers}</strong></div>
        <div className="metric-card"><span>UPI reviews</span><strong>{data.metrics.paymentReviews}</strong></div>
        <div className="metric-card"><span>Active trips</span><strong>{data.metrics.activeTrips}</strong></div>
        <div className="metric-card"><span>Open incidents</span><strong>{data.metrics.openIncidents}</strong></div>
      </section>
      {error && <div className="alert alert-error">{error}</div>}

      <section className="panel admin-section">
        <div className="section-row"><div><span className="eyebrow">Identity and licence</span><h2>Driver verification</h2></div></div>
        <div className="admin-list">
          {data.drivers.length ? data.drivers.map((driver) => (
            <article className="admin-row stacked" key={driver.id}>
              <div className="person-avatar small">{driver.fullName.slice(0, 1)}</div>
              <div className="admin-row-main">
                <strong>{driver.fullName}</strong>
                <span>{driver.phone} · status {driver.approvalStatus} · {driver.reliabilityStrikes} strikes</span>
                <small>
                  {driver.verification ? `${driver.verification.licenseNumber || "No licence"} · DOB ${driver.verification.dateOfBirth || "—"} · expires ${driver.verification.licenseExpiry || "—"} · ${driver.verification.experienceYears ?? "—"} years · ${driver.verification.complete ? "complete" : "incomplete"}` : "Verification profile missing"}
                </small>
                {driver.verification && <div className="document-links">{driver.verification.profilePhotoUrl && <a target="_blank" rel="noreferrer" href={driver.verification.profilePhotoUrl}>Photo ↗</a>}{driver.verification.licenseUrl && <a target="_blank" rel="noreferrer" href={driver.verification.licenseUrl}>Licence ↗</a>}{driver.verification.identityUrl && <a target="_blank" rel="noreferrer" href={driver.verification.identityUrl}>ID ↗</a>}</div>}
              </div>
              <div className="admin-row-actions">
                {["pending", "rejected"].includes(driver.approvalStatus) && <button className="button button-secondary button-small" disabled={Boolean(busyId)} onClick={() => driverAction(driver, "approve")}>Approve</button>}
                {driver.approvalStatus === "approved" && <button className="button button-danger button-small" disabled={Boolean(busyId)} onClick={() => driverAction(driver, "suspend")}>Suspend</button>}
                {driver.approvalStatus === "suspended" && <button className="button button-secondary button-small" disabled={Boolean(busyId)} onClick={() => driverAction(driver, "restore")}>Restore</button>}
                {driver.approvalStatus === "pending" && <button className="button button-ghost button-small" disabled={Boolean(busyId)} onClick={() => driverAction(driver, "reject")}>Reject</button>}
              </div>
            </article>
          )) : <p className="muted">No driver accounts yet.</p>}
        </div>
      </section>

      <section className="panel admin-section warning-panel">
        <div className="section-row"><div><span className="eyebrow">Manual UPI and refunds</span><h2>Payment action queue</h2></div></div>
        {data.payments.length ? <div className="admin-list">{data.payments.map((payment) => (
          <article className="admin-row" key={payment.id}>
            <div className="admin-row-main">
              <strong>{payment.status === "refund_pending" ? `${formatMoney(payment.refundAmountPaise)} refund due` : `${formatMoney(payment.amountPaise)} · UTR ${payment.manualUtr ?? "missing"}`}</strong>
              <span>{payment.trip?.owner?.fullName ?? "Owner"} · {payment.trip?.pickupZone.name} → {payment.trip?.dropZone.name}</span>
              <small>{formatDateTime(payment.createdAt)} · {payment.status === "refund_pending" ? "Verify the outgoing refund in the payment account before closing this item." : "Verify incoming funds independently; never approve using only a screenshot."}</small>
            </div>
            {payment.status === "refund_pending" ? (
              <div className="admin-row-actions">
                <button className="button button-secondary button-small" disabled={Boolean(busyId)} onClick={() => patch(`/api/admin/payments/${payment.id}`, { action: "refund_completed" })}>Refund sent</button>
                <button className="button button-ghost button-small" disabled={Boolean(busyId)} onClick={() => patch(`/api/admin/payments/${payment.id}`, { action: "refund_not_received" })}>Keep pending</button>
              </div>
            ) : (
              <div className="admin-row-actions">
                <button className="button button-secondary button-small" disabled={Boolean(busyId)} onClick={() => patch(`/api/admin/payments/${payment.id}`, { action: "approve" })}>{payment.trip?.status === "cancelled" ? "Funds received — queue refund" : "Funds received"}</button>
                <button className="button button-danger button-small" disabled={Boolean(busyId)} onClick={() => patch(`/api/admin/payments/${payment.id}`, { action: "reject" })}>Reject</button>
              </div>
            )}
          </article>
        ))}</div> : <p className="muted">No payment or refund action is waiting.</p>}
      </section>

      <section className="panel admin-section">
        <div className="section-row"><div><span className="eyebrow">Operations</span><h2>Recent trips</h2></div></div>
        <div className="admin-list">{data.trips.slice(0, 30).map((trip) => (
          <article className="admin-row" key={trip.id}>
            <div className="admin-row-main"><strong>{trip.pickupZone.name} → {trip.dropZone.name}</strong><span>{trip.owner?.fullName ?? "Owner"} · {trip.driver?.fullName ?? "No driver"} · {formatMoney(trip.totalFarePaise)}</span><small>{trip.vehicle?.registrationNumber} · {formatDateTime(trip.createdAt)}</small></div>
            <StatusBadge status={trip.status} />
            <Link className="button button-ghost button-small" href={`/admin/trips/${trip.id}`}>View</Link>
          </article>
        ))}</div>
      </section>

      <section className="panel admin-section danger-panel">
        <div className="section-row"><div><span className="eyebrow">Safety</span><h2>Incident queue</h2><p className="muted">V1 does not automatically decide money or legal liability for safety cases. Record the refund, payout hold or external transfer outcome in the resolution note and reconcile it before closing the case.</p></div></div>
        {data.incidents.length ? <div className="admin-list">{data.incidents.map((incident) => (
          <article className="admin-row stacked" key={incident.id}>
            <div className="admin-row-main"><strong>{incident.category.replaceAll("_", " ")} · {incident.status}</strong><span>{incident.reporter?.fullName ?? "Reporter"} · trip {incident.tripId.slice(0, 8)} · {formatDateTime(incident.createdAt)}</span><small>{incident.description}</small>{incident.evidenceUrls && incident.evidenceUrls.length > 0 && <div className="document-links">{incident.evidenceUrls.map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer">Evidence {index + 1} ↗</a>)}</div>}</div>
            {incident.status === "open" && <div className="admin-row-actions"><button className="button button-secondary button-small" onClick={() => incidentAction(incident, "resolve")}>Resolve</button><button className="button button-ghost button-small" onClick={() => incidentAction(incident, "dismiss")}>Dismiss</button></div>}
          </article>
        ))}</div> : <p className="muted">No incidents reported.</p>}
      </section>

      <section className="panel admin-section">
        <div className="section-row"><div><span className="eyebrow">Payouts</span><h2>Pending driver ledger</h2></div></div>
        {data.ledger.length ? <div className="admin-list">{data.ledger.map((entry) => (
          <article className="admin-row" key={entry.id}><div className="admin-row-main"><strong>{entry.driver?.fullName ?? "Driver"} · {formatMoney(entry.amountPaise)}</strong><span>{entry.entryType.replaceAll("_", " ")} · {entry.note}</span><small>Trip {entry.tripId.slice(0, 8)} · {formatDateTime(entry.createdAt)}</small></div><button className="button button-secondary button-small" disabled={Boolean(busyId)} onClick={() => patch(`/api/admin/ledger/${entry.id}`)}>Mark paid</button></article>
        ))}</div> : <p className="muted">No pending payouts.</p>}
      </section>
    </main>
  );
}
